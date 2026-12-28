const VERSION = '1.1.0';

export class AlshhbaaError extends Error {
  constructor(message, { status = 0, code = 'error', retryAfter } = {}) {
    super(message);
    this.name = 'AlshhbaaError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

function withQuery(url, params) {
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(key, String(value));
  }
  return url;
}

function errorMessage(body, status) {
  const detail = body?.error?.message ?? body?.error ?? body?.detail ?? body?.title;
  return typeof detail === 'string' ? detail : `Request failed (HTTP ${status})`;
}

/** Client for the public Alshhbaa store and website APIs. No API key is needed. */
export function createClient({
  shopUrl = 'https://shop.alshhbaa.com',
  siteUrl = 'https://alshhbaa.com',
  statusUrl = 'https://status.alshhbaa.com',
  timeoutMs = 20_000,
  fetch: fetchImpl = globalThis.fetch,
} = {}) {
  async function request(url, init = {}) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...init,
        headers: {
          Accept: 'application/json',
          'User-Agent': `alshhbaa-cli/${VERSION}`,
          ...init.headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const timedOut = error?.name === 'TimeoutError';
      throw new AlshhbaaError(
        timedOut ? `No answer from ${new URL(url).host} in ${timeoutMs / 1000}s` : `Cannot reach ${new URL(url).host}`,
        { code: timedOut ? 'timeout' : 'network' },
      );
    }

    const text = await response.text();
    let body;
    try {
      // MCP servers may answer as a one-event stream.
      const data = response.headers.get('content-type')?.includes('text/event-stream')
        ? text.split('\n').filter((line) => line.startsWith('data:')).at(-1)?.slice(5)
        : text;
      body = JSON.parse(data);
    } catch {
      body = undefined;
    }

    if (!response.ok) {
      const code =
        { 401: 'unauthorized', 403: 'unauthorized', 404: 'not_found', 429: 'rate_limited' }[response.status] ?? 'http';
      const retryAfter = Number(response.headers.get('retry-after')) || undefined;
      throw new AlshhbaaError(errorMessage(body, response.status), { status: response.status, code, retryAfter });
    }
    if (body === undefined)
      throw new AlshhbaaError(`Unexpected answer from ${new URL(url).host}`, { status: response.status, code: 'invalid_response' });
    return body;
  }

  async function tool(endpoint, name, args) {
    const body = await request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    });
    if (body.error) throw new AlshhbaaError(body.error.message ?? 'Tool call failed', { code: 'tool_error' });
    if (body.result?.isError)
      throw new AlshhbaaError(body.result.content?.[0]?.text ?? 'Tool call failed', { code: 'tool_error' });
    const { resourceUri: _ui, ...data } = body.result?.structuredContent ?? {};
    return data;
  }

  const shop = (path, params = {}) => withQuery(new URL(path, shopUrl), params);
  const site = (path, params = {}) => withQuery(new URL(path, siteUrl), params);
  const shopTool = (name, args) => tool(shop('/.well-known/mcp'), name, args);
  const siteTool = (name, args) => tool(site('/mcp'), name, args);
  const absolute = (path) => (path ? new URL(path, shopUrl).href : path);

  async function getProduct(ref) {
    const args = typeof ref === 'number' || /^\d+$/.test(ref) ? { id: Number(ref) } : { slug: String(ref).toLowerCase() };
    const { product } = await shopTool('get_product_details', args);
    if (!product) throw new AlshhbaaError(`No product "${ref}"`, { status: 404, code: 'not_found' });
    return product;
  }

  return {
    /** Search or list products. Prices include 15% VAT. */
    async searchProducts({ query, category, maxPrice, inStock, limit = 10, cursor } = {}) {
      const data = await request(
        shop('/api/v1/products', {
          q: query,
          category,
          max_price: maxPrice,
          in_stock: inStock ? 1 : undefined,
          limit,
          cursor,
        }),
      );
      return {
        ...data,
        products: data.products.map((product) => ({
          ...product,
          url: absolute(product.url),
          image: absolute(product.image),
        })),
      };
    },
    getProduct,
    async listCategories({ limit = 50 } = {}) {
      return (await shopTool('list_categories', { limit })).categories;
    },
    /**
     * Price a cart with VAT and shipping. Items take a product id or slug. Orders nothing.
     * `stockQuantity` on each line shows whether the asked quantity is available.
     */
    async quoteCart(items) {
      const products = await Promise.all(items.map((item) => getProduct(item.product)));
      const quote = await shopTool('validate_cart', {
        items: products.map((product, index) => ({ productId: product.id, quantity: items[index].quantity ?? 1 })),
      });
      const stockById = new Map(products.map((product) => [product.id, product.stockQuantity]));
      return {
        ...quote,
        items: quote.items.map((item) => ({ ...item, stockQuantity: stockById.get(item.productId) })),
      };
    },
    /** The chandelier size for a space, in metres, with pieces in stock that fit. */
    recommendSize({ space, length, width, height, maxPrice, limit }) {
      return request(
        shop('/api/v1/chandelier-size', { space, length, width, height, max_price: maxPrice, limit }),
      );
    },
    /** A WhatsApp link with the pieces written in. Items take a product id or slug. Sends nothing. */
    async prepareMessage(items, { note } = {}) {
      const products = await Promise.all(items.map((item) => getProduct(item.product)));
      return request(
        shop('/api/v1/whatsapp-message', {
          items: products.map((product, index) => `${product.id}:${items[index].quantity ?? 1}`).join(','),
          note,
        }),
      );
    },
    async searchCities({ query, limit = 10 } = {}) {
      return (await request(shop('/api/v1/cities', { q: query, limit }))).suggestions;
    },
    /** The token comes from the customer's own order link. */
    getOrderStatus({ id, token }) {
      return request(shop(`/api/v1/orders/${encodeURIComponent(id)}/status`, { token }));
    },
    listProjects({ category, limit = 10, cursor } = {}) {
      return request(site('/api/v1/projects', { category, limit, cursor }));
    },
    // The site answers with its few best matches and takes no limit itself.
    async searchProjects({ query, locale = 'en', limit }) {
      return (await siteTool('search_projects', { query, locale })).projects.slice(0, limit);
    },
    getPricing({ locale = 'en' } = {}) {
      return siteTool('get_pricing_guidance', { locale });
    },
    getContact() {
      return request(site('/api/v1/contact'));
    },
    getStatus() {
      return request(new URL('/api/status', statusUrl));
    },
  };
}

export { VERSION };
