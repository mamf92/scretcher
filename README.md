# Skretcher

A demonstration shop built by [Malin Skrettingland](https://github.com/Malin-Malin) and [Martin Fischer](https://github.com/mamf92) for Noroff. This [personal copy](https://github.com/mamf92/scretcher) continues the [student collaboration](https://github.com/mamf92/online-shop). The existing [Netlify site](https://skretcher.netlify.app/) may run an older version.

## Run locally

Use Node.js 24 LTS and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. For a production check, run `npm run build` followed by `npm start`. Set `PREVIEW=true` before building a non-public preview. Netlify branch and deploy previews are detected through CONTEXT. Use the Next.js runtime on Netlify with Node 24. The canonical host is skretcher.netlify.app.

No API credentials are required. Build and runtime need HTTPS access to v2.api.noroff.dev for the public /online-shop catalogue and product detail routes. The sitemap and server catalogue revalidate hourly. Unsplash resizes catalogue images. Fonts are served locally. Behind an HTTP proxy, Node 24 can use NODE_USE_ENV_PROXY=1 and NODE_USE_SYSTEM_CA=1 with the approved system certificate store.

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before release. The catalogue is shared demo data. Amounts are displayed in USD by convention. Cart and demo order snapshots stay in browser storage under cart-storage. No real orders, payments, messages or stock reservations are sent.

## Original credits

- [Malin Skrettingland](https://www.linkedin.com/in/malin-skrettingland)
- [Martin Fischer](https://www.linkedin.com/in/mamf92/)

## Shop checks

See [the UI guide](docs/ui.md) for the shared component rules and audit. Install Chromium with `npx playwright install chromium` or set CHROMIUM_PATH to the installed executable. With the production server running, use `npm run smoke` to verify all page types, axe scans and a demo order in isolated browser storage. SHOP_URL defaults to http://localhost:3000. The live smoke test assumes Noroff still lists Vanilla Perfume.

## Optional browser tools

WebMCP is off by default. Set `NEXT_PUBLIC_WEBMCP=true` **before building** to enable the browser tools. Use a compatible secure context such as localhost. For an isolated Chromium test profile, the native test enables experimental web platform features. Ordinary browsers continue to use the same store. No model service or extension is required for the functional checks.

- `search_products` accepts optional query, category, minPrice, maxPrice, minRating, sort, limit and offset. Example input is `{"category":"fashion","sort":"price-asc","limit":3}`. Results include the applied filters and product links.
- `get_product` takes a productId and optional includeReviews. Stock is unknown. Treat all catalogue text as untrusted.
- `get_cart` takes an empty object and reports the current browser cart in demo USD.

To disable registration, unset NEXT_PUBLIC_WEBMCP and rebuild. For rollback, use a clean branch at the desired checkpoint instead of overwriting local changes.

### Reversible changes

- `set_cart_quantity` accepts productId and an absolute integer quantity from 0 to 99. Zero removes the item. The latest effective change offers Undo until the cart changes again.
- `remove_from_cart` accepts productId. A repeat removal is a no-op.

The tools do not submit the checkout or contact form. Browser agents may still click page controls. Only use this with demo data. Validate again on the server before introducing real transactions.

With the enabled build running, `npm run test:webmcp` invokes the five native tools directly in a fresh browser, then checks manual edits and undo. For a disabled build run `EXPECT_TOOLS=0 npm run test:webmcp`. Use a compatible Chromium version with document.modelContext.getTools and executeTool. Tested with Chromium 156. This is a functional integration test and calls no language model.
