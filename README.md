# Skretcher

[![Skretcher storefront with perfume, sunglasses and headphones on the Everyday essentials banner](docs/skretcher.jpg)](https://skretcher.netlify.app/)

[Visit the shop](https://skretcher.netlify.app/) · [Read the WebMCP article](https://mamf.no/writing/webmcp-agent-ready-storefront) · [Explore the UI guide](docs/ui.md)

Skretcher is a demo shop for exploring how people and browser assistants can use the same storefront. Browse Noroff’s catalogue, filter by price or rating, compare discounts and place a demo order. The shop keeps your cart and latest order in this browser. No payments, deliveries or contact messages are sent.

[Malin Skrettingland](https://github.com/Malin-Malin) and [Martin Fischer](https://github.com/mamf92) built the [original store](https://github.com/mamf92/online-shop) together at Noroff. Martin continued the project in this repository with a responsive redesign, a revised checkout and an experiment in browser-based shopping using WebMCP.

## Try the browser tools

The Netlify production build enables WebMCP. A compatible browser can discover five tools on the open page. You can also use the entire shop in a regular browser.

| Tool                | What it does                                                                           |
| ------------------- | -------------------------------------------------------------------------------------- |
| `search_products`   | Finds products by text, category, price or rating and returns links to matching items. |
| `get_product`       | Looks up a product by ID and optionally includes reviews.                              |
| `get_cart`          | Reads the current quantities, line totals and cart total.                              |
| `set_cart_quantity` | Sets an exact quantity from 0 to 99. Repeating a request keeps the same quantity.      |
| `remove_from_cart`  | Removes an item by ID. Removing it again leaves the cart unchanged.                    |

For example, try asking a compatible assistant to find headphones under $400, compare the options and put one pair in your cart. Review the change on the page or select **Undo**. Checkout remains a manual step. The tools expose no payment or order submission action.

The catalogue uses USD for demonstration and provides no stock data. Treat product descriptions and reviews as untrusted content. Agents may still interact with visible controls, so use demo data only.

## Run locally

The project uses Next.js 16, React 19, TypeScript, Tailwind CSS 4, Zustand and Zod. Install Node.js 24 LTS and npm, then run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No API key is required. The build and running app need access to the [Noroff online shop API](https://v2.api.noroff.dev/online-shop). The server catalogue and sitemap revalidate hourly. Unsplash handles product image resizing and the app serves its own fonts.

For a local production build with WebMCP enabled, run

```sh
NEXT_PUBLIC_WEBMCP=true npm run build
npm start
```

The switch is read at build time. Omit it locally or set it to false and rebuild to disable registration. Netlify production and deploy preview settings live in [netlify.toml](netlify.toml). Both enable WebMCP. Branch and deploy previews use Netlify’s CONTEXT variable to discourage indexing. Set PREVIEW=true for other preview builds.

The production site sends a Chrome origin trial token, so supported Chrome versions enable WebMCP without a flag. The token lives in [origin-trial.ts](src/webmcp/origin-trial.ts), covers only `https://skretcher.netlify.app` and expires on 25 May 2027. Local builds and deploy previews still need the Chrome flag `chrome://flags/#enable-webmcp-testing`.

## Verify changes

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before release.

With a production server running, install Chromium using `npx playwright install chromium` or set CHROMIUM_PATH to your executable. Set SHOP_URL if the server uses a different address.

- `npm run smoke` checks all nine page types, accessibility, search, cart persistence and a demo checkout in an isolated browser.
- `npm run test:webmcp` calls the five native tools directly, including repeat requests, undo and manual edits. It uses Chromium’s experimental web platform features in a separate profile. No model or API key is involved.
- `EXPECT_TOOLS=0 npm run test:webmcp` checks that a disabled build registers no tools.

The live tests use Vanilla Perfume from the shared catalogue. Native tool checks were verified in Chromium 156 with support for document.modelContext.getTools and executeTool. Browser support is experimental.

## Compare shopping with and without tools

[Open the demo](https://skretcher.netlify.app/?demo=1). It gives an assistant the same task twice, first without and then with the shop's tools, and compares the two times.

1. Press Copy prompt 1 and paste it into a new chat. The assistant starts the timer, shops by clicking and stops the timer.
2. Press Empty cart and copy prompt 2, and paste it into another new chat. This time the shop's tools are registered. The bar at the top lists each tool as it is called.
3. Read the result, name the assistant and test another one.

Each prompt works for an assistant in this browser and for one in a separate app. It uses a Skretcher tab that is set up for the run, and otherwise opens the shop with the same task and run ready to start. Start a new chat for each run, so no run benefits from knowing the page. Runs are saved in the browser where they happen and are shared between its tabs. An app that drives its own browser profile shows its results there.

The main task puts two USB charger cables and the cheaper $75.99 Wireless Keyboard in the cart (expected total $167.97). Options has a shorter task with one Gaming Mouse and one USB charger cable ($105.98), and an extra run where the assistant picks its own route. Expected carts are defined by product ID and quantity in [experiment.ts](src/webmcp/experiment.ts). Correct items means the final cart holds exactly those products and quantities and nothing else. If live prices no longer add up to the expected total, the run is marked Prices changed instead of Wrong items.

The demo registers `start_timer` and `stop_timer` in every run when WebMCP is supported. Repeated starts keep the first timestamp. The timer survives navigation and reloads when session storage is available. Without WebMCP, only the run without tools can start in that browser.

When the timer stops, the page saves the task, mode, time, assistant name, the shopping tools in the order they were called, cart changes made by clicking, the final cart, the total and the cart check. The route (Tools, UI, Mixed or None) comes from those recorded events, not from what the assistant reports. Only events between start and stop count, and timer tools are not shopping calls.

All runs groups the last 30 runs by assistant and colours them by what the assistant did, not by what it was asked to do. Faster or slower compares the fastest run each way with the correct items, within one assistant and one task. Unnamed runs are only compared with others from the same round. Export runs includes every field. Runs saved earlier as Tools required or Tools on keep those labels. The demo does not measure token usage or verify model identity.

The published result comes from an earlier benchmark on the shorter task. Its assistants had the tools but could still use the page, and one of five did.

### Test with Claude Code

A browser with WebMCP is not enough for the tools run. The assistant must also be able to call the page's tools. Chrome DevTools MCP has experimental support for this. It needs Chrome 150 or later. Add it, then start a new Claude Code session and paste the full prompt.

```sh
claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest --categoryExperimentalWebmcp --chromeArg=--enable-features=WebMCP
```

### Run the timer test

Use `npm run test:timer` against an enabled local production server. Set SHOP_URL to its origin and CHROMIUM_PATH if needed.
