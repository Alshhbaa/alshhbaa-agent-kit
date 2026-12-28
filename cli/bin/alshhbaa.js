#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { AlshhbaaError, createClient, VERSION } from '../src/index.js';

const HELP = `alshhbaa ${VERSION}: Alshhbaa Brassware (نحاسيات الشهباء) from the terminal

Usage: alshhbaa <command> [options]

Store (shop.alshhbaa.com)
  search [words]            Find products  (--category <slug>, --limit, --cursor)
  product <slug|id>         Price, stock and specifications
  categories                List store departments
  cart <slug|id>[:qty] ...  Price a cart with VAT and shipping (orders nothing)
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
  --json                    Print JSON (for scripts and agents)
  --lang <ar|en>            Language of website content (default: en)
  -h, --help   -v, --version

Prices are in SAR and include 15% VAT. Product names are Arabic; search works best in Arabic.
Buying is always finished by a person at https://shop.alshhbaa.com/checkout

Examples
  npx alshhbaa search "ثريا كريستال" --limit 5
  npx alshhbaa cart ttd-3374:2 --json

Exit codes: 0 ok, 1 failed, 2 wrong usage, 3 not found`;

const MCP_CONFIG = {
  mcpServers: {
    'alshhbaa-store': { type: 'streamable-http', url: 'https://shop.alshhbaa.com/.well-known/mcp' },
    'alshhbaa-projects': { type: 'streamable-http', url: 'https://alshhbaa.com/mcp' },
  },
};

class UsageError extends Error {}

const sar = (value) => `${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })} SAR`;
const stock = (inStock) => (inStock ? 'in stock' : 'sold out');

function wholeNumber(value, name, max) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || number < 1 || number > max)
    throw new UsageError(`${name} must be a whole number from 1 to ${max}`);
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
