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

The switch is read at build time. Omit it locally or set it to false and rebuild to disable registration. Netlify production settings live in [netlify.toml](netlify.toml). Branch and deploy previews use Netlify’s CONTEXT variable to discourage indexing. Set PREVIEW=true for other preview builds.

The production site sends a Chrome origin trial token, so supported Chrome versions enable WebMCP without a flag. The token lives in [origin-trial.ts](src/webmcp/origin-trial.ts), covers only `https://skretcher.netlify.app` and expires on 25 May 2027. Local builds and deploy previews still need the Chrome flag `chrome://flags/#enable-webmcp-testing`.

## Verify changes

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before release.

With a production server running, install Chromium using `npx playwright install chromium` or set CHROMIUM_PATH to your executable. Set SHOP_URL if the server uses a different address.

- `npm run smoke` checks all nine page types, accessibility, search, cart persistence and a demo checkout in an isolated browser.
- `npm run test:webmcp` calls the five native tools directly, including repeat requests, undo and manual edits. It uses Chromium’s experimental web platform features in a separate profile. No model or API key is involved.
- `EXPECT_TOOLS=0 npm run test:webmcp` checks that a disabled build registers no tools.

The live tests use Vanilla Perfume from the shared catalogue. Native tool checks were verified in Chromium 156 with support for document.modelContext.getTools and executeTool. Browser support is experimental.

## Compare shopping with and without tools

[Open the shopping timer](https://skretcher.netlify.app/?demo=1). Copy the short prompt for an assistant that already controls the tab, or the full prompt for one in another tab, a phone app or a desktop app. Both ask the assistant to start the timer, do the task and stop the timer, first in UI only and then in Tools required, and report both times. The full prompt also tells the assistant to open the shop in a browser it can control. Each run starts with an empty cart. UI only disables shopping tools. Free choice, available in the Run mode menu, allows the assistant to choose its method. Tools required checks for native cart edits and a successful final get_cart. The check does not prove that the assistant never looked at the UI. The page does not run a model. No API key belongs on the page. Leave private information out of the prompt.

The demo registers `start_timer` and `stop_timer` in all three modes when WebMCP is supported. Select UI only to leave just those two functions. Without WebMCP, use the timer buttons and UI only mode. Start locks the selected mode. Repeated starts keep the first timestamp. The timer survives navigation and reloads when session storage is available.

The page checks browser support before timing. A completed UI trial in an unsupported browser records a skipped WebMCP run without assigning it a time. If registration fails or the assistant cannot access registered tools, select the reason under Recent runs. Export JSON preserves these outcomes. The published results cover ten separate controlled trials from the earlier two-mode benchmark. Repeating a task in one conversation can give the second run an advantage.

The last ten runs include elapsed wall time, model label, prompt and shopping tool invocation count, including attempts that return errors. They stay in the tab. A zero count means the assistant did not call the shopping tools during the timed interval. Compare the final cart manually, then restore the same starting cart before switching modes. The demo does not measure token usage, verify model identity or grade success.

### Test with Claude Code

A browser with WebMCP is not enough for the tools run. The assistant must also be able to call the page's tools. Chrome DevTools MCP has experimental support for this. It needs Chrome 150 or later. Add it, then start a new Claude Code session and paste the full prompt.

```sh
claude mcp add chrome-devtools --scope user -- npx -y chrome-devtools-mcp@latest --categoryExperimentalWebmcp --chromeArg=--enable-features=WebMCP
```

### Run the timer test

Use `npm run test:timer` against an enabled local production server. Set SHOP_URL to its origin and CHROMIUM_PATH if needed.
