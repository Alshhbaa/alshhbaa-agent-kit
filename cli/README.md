# alshhbaa

The official command line tool and JavaScript SDK for **Alshhbaa Brassware (نحاسيات الشهباء)**, the chandelier workshop and store in Jeddah, Saudi Arabia: [alshhbaa.com](https://alshhbaa.com) and [shop.alshhbaa.com](https://shop.alshhbaa.com).

Search the catalogue, read live prices and stock, price a cart, follow an order and browse finished projects. No account or API key.

```bash
npx alshhbaa search "ثريا كريستال" --limit 5
```

Or install it with `npm install -g alshhbaa`. It needs Node.js 18 or newer and has no dependencies.

## Commands

| Command | What it does |
| --- | --- |
| `alshhbaa search [words]` | Find products. `--category <slug>`, `--max-price <SAR>`, `--in-stock`, `--limit`, `--cursor` |
| `alshhbaa product <slug\|id>` | Price, stock and specifications |
| `alshhbaa categories` | Store departments and their slugs |
| `alshhbaa cart <slug\|id>[:qty] ...` | Price a cart with VAT and shipping |
| `alshhbaa size <length>x<width>` | Chandelier size for a space, in metres, with pieces in stock that fit. `--space`, `--height`, `--max-price`, `--limit` |
| `alshhbaa message <slug\|id>[:qty] ...` | A WhatsApp link with the pieces written in, for you to send. `--note` |
| `alshhbaa cities [name]` | Cities we ship to |
| `alshhbaa order <id> --token <token>` | Order status |
| `alshhbaa projects [words]` | Completed installations. `--category`, `--limit`, `--cursor` |
| `alshhbaa pricing` | How projects and custom pieces are priced |
| `alshhbaa contact` | Showrooms, WhatsApp and email |
| `alshhbaa status` | Whether the store, website and forms are working |
| `alshhbaa mcp` | MCP server config for AI clients |

`--json` prints JSON for scripts and agents, and errors as JSON on stderr. `--lang ar` gives website content in Arabic.

Exit codes: `0` ok, `1` failed, `2` wrong usage, `3` not found.

## Good to know

- Prices are in Saudi riyals and include 15% VAT.
- Product names are Arabic, so Arabic search words work best (`ثريا` chandelier, `مورانو` Murano, `ماري تريزا` Maria Theresa).
- The tool never places an order or takes payment. A person finishes the purchase at [shop.alshhbaa.com](https://shop.alshhbaa.com).
- An order token comes from the customer's own order link. Prefer the `ALSHHBAA_ORDER_TOKEN` variable over `--token`, which stays in shell history.

## SDK

```js
import { createClient } from 'alshhbaa';

const alshhbaa = createClient();

const { products } = await alshhbaa.searchProducts({ query: 'ثريا', limit: 5 });
const quote = await alshhbaa.quoteCart([{ product: products[0].slug, quantity: 1 }]);
console.log(quote.total, quote.currency);
```

Types are included. Failed calls throw `AlshhbaaError` with `code`, `status` and, when rate limited, `retryAfter` in seconds.

Methods: `searchProducts`, `getProduct`, `listCategories`, `quoteCart`, `recommendSize`, `prepareMessage`, `searchCities`, `getOrderStatus`, `listProjects`, `searchProjects`, `getPricing`, `getContact`, `getStatus`.

## Links

[API docs](https://shop.alshhbaa.com/docs/api) · [Store MCP server](https://shop.alshhbaa.com/mcp) · [Website developer guide](https://alshhbaa.com/developers/) · [Agent kit](https://github.com/Alshhbaa/alshhbaa-agent-kit)

MIT License
