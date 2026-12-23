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
