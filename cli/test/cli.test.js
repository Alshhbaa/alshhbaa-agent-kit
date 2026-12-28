import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createClient, VERSION } from '../src/index.js';
import pkg from '../package.json' with { type: 'json' };

const BIN = fileURLToPath(new URL('../bin/alshhbaa.js', import.meta.url));
const LAMP = { id: 7, slug: 'lamp-7', name: 'ثريا', sku: 'LAMP-7', price: 115, inStock: true, stockQuantity: 1 };
let server;
let origin;

before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { 'content-type': 'application/json', ...headers });
      res.end(JSON.stringify(body));
    };
    if (url.pathname === '/api/v1/products') {
      if (url.searchParams.get('q') === 'busy') return send(429, { error: 'slow down' }, { 'retry-after': '9' });
      return send(200, {
        products: [{ ...LAMP, salePrice: 100, url: '/products/lamp-7', image: '/media/7.webp' }],
        total: 1,
        pagination: { limit: 1, nextCursor: null, hasMore: false },
      });
    }
    if (url.pathname === '/.well-known/mcp') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const { name, arguments: args } = JSON.parse(raw).params;
      const structuredContent =
        name === 'get_product_details'
          ? { resourceUri: 'ui://x', product: args.slug === 'lamp-7' || args.id === 7 ? LAMP : null }
          : {
              items: args.items.map((i) => ({ ...i, name: 'ثريا', lineTotal: 115 * i.quantity, url: 'u' })),
              subtotalWithVat: 230, vatIncluded: 30, shipping: 0, total: 230, currency: 'SAR',
            };
      // Answer as an event stream: the servers may do so.
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      return res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: 1, result: { structuredContent } })}\n\n`);
    }
    send(404, { error: { code: 'not_found', message: 'API endpoint not found.' } });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function run(...args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [BIN, ...args], { env: { ...process.env, ALSHHBAA_SHOP_URL: origin } }, (error, stdout, stderr) =>
      resolve({ code: error?.code ?? 0, stdout, stderr }),
    );
  });
}

test('the version is the same everywhere', () => assert.equal(VERSION, pkg.version));

test('search shows the sale price and full links', async () => {
  const { products } = await createClient({ shopUrl: origin }).searchProducts({ query: 'ثريا' });
  assert.equal(products[0].url, `${origin}/products/lamp-7`);
  assert.match((await run('search', 'ثريا')).stdout, /100 SAR {2}in stock/);
});

test('cart accepts a slug or id and warns when stock is short', async () => {
  const quote = JSON.parse((await run('cart', 'lamp-7:2', '--json')).stdout);
  assert.deepEqual([quote.items[0].productId, quote.items[0].stockQuantity, quote.total], [7, 1, 230]);
  assert.match((await run('cart', '7:2')).stdout, /Only 1 in stock/);
});

test('exit codes and JSON errors', async () => {
  const missing = await run('product', 'nope', '--json');
  assert.equal(missing.code, 3);
  assert.equal(JSON.parse(missing.stderr).error.code, 'not_found');
  for (const args of [['bogus'], ['cart'], ['cart', 'a:0'], ['search', '--limit', '99'], ['search', '--nope'], ['order', '1']])
    assert.equal((await run(...args)).code, 2, args.join(' '));
  const busy = await run('search', 'busy');
  assert.equal(busy.code, 1);
  assert.match(busy.stderr, /Try again in 9s/);
});
