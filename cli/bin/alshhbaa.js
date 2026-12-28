#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { AlshhbaaError, createClient, VERSION } from '../src/index.js';

const HELP = `alshhbaa ${VERSION}: Alshhbaa Brassware (نحاسيات الشهباء) from the terminal

Usage: alshhbaa <command> [options]

Store (shop.alshhbaa.com)
  search [words]            Find products  (--category <slug>, --max-price <SAR>, --in-stock, --limit, --cursor)
  product <slug|id>         Price, stock and specifications
  categories                List store departments
  cart <slug|id>[:qty] ...  Price a cart with VAT and shipping (orders nothing)
  size <length>x<width>     Chandelier size for a space, in metres, with pieces that fit
                            (--space, --height, --max-price, --limit)
  message <slug|id>[:qty]   A WhatsApp link with the pieces written in, for you to send  (--note)
  cities [name]             Cities we ship to
  order <id> --token <t>    Order status, with the token from the customer's order link

Showroom and projects (alshhbaa.com)
  projects [words]          Completed installations  (--category, --limit, --cursor)
  pricing                   How projects and custom pieces are priced
  contact                   Showrooms, WhatsApp and email

Other
  status                    Are the store, website and forms working?
  mcp                       Print the MCP server config for AI clients

Options
  --space <kind>            room (default), majlis, dining, stairwell, dome or hall
  --json                    Print JSON (for scripts and agents)
  --lang <ar|en>            Language of website content (default: en)
  -h, --help   -v, --version

Prices are in SAR and include 15% VAT. Product names are Arabic; search works best in Arabic.
Buying is always finished by a person at https://shop.alshhbaa.com/checkout

Examples
  npx alshhbaa search "ثريا كريستال" --limit 5
  npx alshhbaa cart ttd-3374:2 --json
  npx alshhbaa size 9x5 --space majlis --height 3.2

Exit codes: 0 ok, 1 failed, 2 wrong usage, 3 not found`;

const MCP_CONFIG = {
  mcpServers: {
    'alshhbaa-store': { type: 'streamable-http', url: 'https://shop.alshhbaa.com/.well-known/mcp' },
    'alshhbaa-projects': { type: 'streamable-http', url: 'https://alshhbaa.com/mcp' },
  },
};

const SPACES = ['room', 'majlis', 'dining', 'stairwell', 'dome', 'hall'];

class UsageError extends Error {}

const sar = (value) => `${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })} SAR`;
const stock = (inStock) => (inStock ? 'in stock' : 'sold out');

function wholeNumber(value, name, max) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < 1 || number > max)
    throw new UsageError(`${name} must be a whole number from 1 to ${max}`);
  return number;
}

function positiveNumber(value, name) {
  const number = Number(value);
  if (!value?.trim() || !Number.isFinite(number) || number <= 0) throw new UsageError(`${name} must be a number above 0`);
  return number;
}

function cartItem(argument) {
  const [product, quantity = '1', extra] = argument.split(':');
  if (!product || extra !== undefined) throw new UsageError(`"${argument}" should look like ttd-3374:2`);
  return { product, quantity: wholeNumber(quantity, 'Quantity', 999) };
}

function needOne(words, what) {
  if (words.length !== 1) throw new UsageError(`Give one ${what}`);
  return words[0];
}

/** Each command returns the data for --json and the text for people. */
const commands = {
  async search(api, words, options) {
    const data = await api.searchProducts({ query: words.join(' '), ...options });
    const { hasMore, nextCursor } = data.pagination;
    const lines = data.products.map(
      (p) => `${p.name}\n  ${p.slug}  ${sar(p.salePrice ?? p.price)}  ${stock(p.inStock)}\n  ${p.url}`,
    );
    if (!lines.length) lines.push('No products found. Try one Arabic word, such as ثريا');
    if (hasMore) lines.push(`More: add --cursor ${nextCursor}`);
    return [data, lines.join('\n\n')];
  },
  async product(api, words) {
    const p = await api.getProduct(needOne(words, 'product slug or id'));
    return [p, `${p.name}\n${p.sku}  ${sar(p.price)}  ${stock(p.inStock)}\n${p.url}\n\n${p.description}`];
  },
  async categories(api) {
    const data = await api.listCategories();
    return [data, data.map((c) => `${c.slug}  ${c.name}`).join('\n')];
  },
  async cart(api, words) {
    if (!words.length) throw new UsageError('Give at least one product, such as ttd-3374:2');
    const q = await api.quoteCart(words.map(cartItem));
    const lines = q.items.map(
      (i) =>
        `${i.quantity} x ${i.name}  ${sar(i.lineTotal)}${i.quantity > i.stockQuantity ? `\n  Only ${i.stockQuantity} in stock` : ''}`,
    );
    lines.push(
      '',
      `Products  ${sar(q.subtotalWithVat)} (VAT ${sar(q.vatIncluded)} included)`,
      `Shipping  ${sar(q.shipping)}`,
      `Total     ${sar(q.total)}`,
      '',
      'Nothing was ordered. Buy at:',
      ...q.items.map((i) => i.url),
    );
    return [q, lines.join('\n')];
  },
  async size(api, words, { maxPrice, limit }, { space = 'room', height }) {
    if (!SPACES.includes(space)) throw new UsageError(`--space must be one of: ${SPACES.join(', ')}`);
    const dome = space === 'dome';
    const measures = needOne(words, dome ? 'diameter in metres, such as 4' : 'size in metres, such as 5x4').split(/[x×*]/i);
    if (measures.length !== (dome ? 1 : 2))
      throw new UsageError(dome ? 'A dome takes its diameter only, such as 4' : 'Give length and width, such as 5x4');
    const [length, width] = measures.map((value) => positiveNumber(value, 'Each measurement'));
    const data = await api.recommendSize({
      space,
      length,
      width,
      height: height === undefined ? undefined : positiveNumber(height, '--height'),
      maxPrice,
      limit,
    });
    if (data.ceilingTooLow)
      return [data, `The ceiling is too low for a hanging chandelier: choose a light that sits against it.\n${data.calculatorUrl}`];
    const { diameterCm: d, heightCm: h } = data;
    const lines = [
      `${data.chandeliers} x chandelier, ${d.min}-${d.max} cm wide, ${h.min}-${h.max} cm tall`,
      `Bottom of the chandelier ${data.floorToBottomCm} cm above the floor`,
    ];
    if (data.ceilingAssumed) lines.push(`For a ${data.usedMetres.height} m ceiling; add --height for yours`);
    lines.push('', data.products.length ? 'In stock and fits:' : 'Nothing in stock fits right now.');
    for (const p of data.products)
      lines.push(`${p.name}\n  ${p.slug}  ${p.diameterCm} cm  ${p.price === null ? 'price on request' : sar(p.price)}\n  ${p.url}`);
    lines.push('', data.calculatorUrl);
    return [data, lines.join('\n')];
  },
  async message(api, words, _options, { note }) {
    if (!words.length) throw new UsageError('Give at least one product, such as ttd-3374:2');
    const data = await api.prepareMessage(words.map(cartItem), { note });
    return [data, `${data.message}\n\nNothing was sent. Open this to send it:\n${data.whatsappUrl}`];
  },
  async cities(api, words, { limit }) {
    const data = await api.searchCities({ query: words.join(' '), limit });
    return [data, data.map((c) => c.label).join('\n') || 'No city found'];
  },
  async order(api, words, _options, { token }) {
    const id = wholeNumber(needOne(words, 'order number'), 'Order number', Number.MAX_SAFE_INTEGER);
    if (!token) throw new UsageError('Add --token, or set ALSHHBAA_ORDER_TOKEN. It is in the order link.');
    const data = await api.getOrderStatus({ id, token });
    return [data, JSON.stringify(data, null, 2)];
  },
  async projects(api, words, options, { lang }) {
    const arabic = lang === 'ar';
    if (words.length) {
      if (options.category || options.cursor)
        throw new UsageError('--category and --cursor list projects; leave out the search words to use them');
      const data = await api.searchProjects({ query: words.join(' '), locale: lang, limit: options.limit });
      const url = (p) => `https://alshhbaa.com/${arabic ? '' : 'en/'}projects/${p.slug}/`;
      return [data, data.map((p) => `${p.name}  (${p.location})\n  ${url(p)}`).join('\n') || 'No projects found'];
    }
    const data = await api.listProjects(options);
    const lines = data.projects.map(
      (p) => `${arabic ? p.titleAr : p.title}  (${p.location})\n  ${arabic ? p.urlAr : p.url}`,
    );
    if (data.next_cursor) lines.push(`More: add --cursor ${data.next_cursor}`);
    return [data, lines.join('\n') || 'No projects found'];
  },
  async pricing(api, _words, _options, { lang }) {
    const data = await api.getPricing({ locale: lang });
    return [data, data.packages.map((p) => `${p.name}\n  ${p.details}`).join('\n')];
  },
  async contact(api) {
    const data = await api.getContact();
    const showrooms = data.showrooms.map((s) => `${s.name}\n  ${s.address}`);
    return [data, [`WhatsApp  ${data.whatsapp.split('?')[0]}`, `Email     ${data.email}`, '', ...showrooms].join('\n')];
  },
  async status(api) {
    const data = await api.getStatus();
    return [data, data.services.map((s) => `${s.status.padEnd(9)} ${s.name}`).join('\n')];
  },
  async mcp() {
    return [MCP_CONFIG, JSON.stringify(MCP_CONFIG, null, 2)];
  },
};

function readArguments(argv) {
  try {
    return parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        json: { type: 'boolean' },
        lang: { type: 'string', default: 'en' },
        category: { type: 'string' },
        limit: { type: 'string' },
        cursor: { type: 'string' },
        'max-price': { type: 'string' },
        'in-stock': { type: 'boolean' },
        space: { type: 'string' },
        height: { type: 'string' },
        note: { type: 'string' },
        token: { type: 'string', default: process.env.ALSHHBAA_ORDER_TOKEN },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
}

async function main(argv) {
  const { values, positionals } = readArguments(argv);
  const [name, ...words] = positionals;
  if (values.version) return console.log(VERSION);
  if (values.help || !name || name === 'help') return console.log(HELP);
  if (!Object.hasOwn(commands, name)) throw new UsageError(`Unknown command "${name}"`);
  if (!['ar', 'en'].includes(values.lang)) throw new UsageError('--lang must be ar or en');

  const options = { category: values.category, cursor: values.cursor };
  if (values['in-stock']) options.inStock = true;
  if (values['max-price'] !== undefined) options.maxPrice = positiveNumber(values['max-price'], '--max-price');
  if (values.limit !== undefined) options.limit = wholeNumber(values.limit, '--limit', 50);

  const api = createClient({
    shopUrl: process.env.ALSHHBAA_SHOP_URL || undefined,
    siteUrl: process.env.ALSHHBAA_SITE_URL || undefined,
    statusUrl: process.env.ALSHHBAA_STATUS_URL || undefined,
  });
  const [data, text] = await commands[name](api, words, options, values);
  console.log(values.json ? JSON.stringify(data, null, 2) : text);
}

const argv = process.argv.slice(2);
try {
  await main(argv);
} catch (error) {
  const isUsage = error instanceof UsageError;
  if (!isUsage && !(error instanceof AlshhbaaError)) throw error;
  const code = isUsage ? 'usage' : error.code;
  if (argv.includes('--json')) {
    console.error(JSON.stringify({ error: { code, message: error.message, retryAfter: error.retryAfter } }));
  } else {
    console.error(error.message);
    if (error.retryAfter) console.error(`Try again in ${error.retryAfter}s`);
    if (isUsage) console.error('Run "alshhbaa --help" to see the commands');
  }
  process.exitCode = isUsage ? 2 : code === 'not_found' ? 3 : 1;
}
