# Skretcher UI guide

Start with the public shop routes and the examples below. The collection hero is an original generated campaign still life. Product images and pricing come from the Noroff catalogue.

## Rules for adding a page

- Use one main landmark with an ID of main and tabIndex set to −1 for the keyboard skip link. Use shell to share the header and footer edges, page for vertical rhythm, and one page-title. Use section-title for subsequent headings.
- Use DM Sans for controls and reading, Fraunces for display type. The fonts ship locally. Use eyebrow for small group labels. Keep long names visible. The grid fits two, three or four columns and allows each title area to grow, keeping row prices aligned.
- Use foreground on background, muted for secondary text, surface for grouping and line for dividers. Primary and danger adapt to the system colour preference. Accent always takes dark ink. Inspect dark mode, reduced motion, keyboard focus and narrow screens when adding a variant.
- Use icon-button with an accessible name. Use button for the main action and add button-outline for a secondary action. Use a link for navigation. Native disabled controls and status messages communicate pending work. Avoid relying only on colour.
- Use field on inputs, selects and textareas. Include visible labels or an accessible name for compact controls. Associate field-error text with the failing control. Use role="status" for polite updates, role="alert" for urgent errors, and retain valid input.
- Use SafeImage for dynamic URLs. A decorative image next to an equivalent product title can use an empty alt. A standalone product photograph needs a meaningful fallback. Show badge over the image for a valid discount.

## Examples

~~~tsx
<main id="main" tabIndex={-1} className="shell page">
  <h1 className="page-title">Shopping cart</h1>
  <Link href="/#shop" className="button button-outline">Continue shopping</Link>
  <button className="button" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
</main>

<Price product={product} />
<Rating rating={product.rating} />
<Quantity label={product.title} value={quantity} onChange={setQuantity} />
~~~

Price, Rating and Discount live in src/components/ui/product-info.tsx. Quantity lives in src/components/ui/quantity.tsx. The product and cart use the store limit. The pill-shaped count in Header and the order summary use the same cart.

## Review record

The review folder pairs before and after screenshots using the route and viewport width. Example filenames include home-375.jpg, categories-fashion-768.jpg and products-109566af-c5c2-4f87-86cb-76f36fb8d378-1440.jpg.

| Baseline evidence | User impact | Change and recheck |
|---|---|---|
| Home and categories, 375–1440 | High. Separate containers, fixed tiles and small labels made browsing difficult. The original hero had no shopping action. | Shared shell, responsive type, flexible tiles and a direct collection link. Checked home at 320 dark, 375, 768 and 1440. |
| Home and category detail, 375–1440 | High. Images were missing. The browse price could differ from the discounted detail price. | Responsive image loader, shared price and discount rules. Verified rendered mobile prices and photography. |
| Home, 375 | High. Search, filter and navigation had separate interfaces, with little recovery guidance. | Shared catalogue criteria and URL state. Browser check reached six fashion items, an empty result and six items after Back. Escape returned focus to the menu trigger. |
| Product, 375–1440 | High. Small side-by-side copy and a fixed-height image left little room for long text. Adding an item had limited feedback. | Fluid image and text layout, visible review count, bounded stepper, cart confirmation and cart link. Recheck via the shopping smoke test. |
| Cart, checkout and success, 375–1440 | High. A payment label obscured the simulation. | Shared controls, edit and review actions, explicit demo language and empty order handling. Verify reload and summary with the smoke test. |
| Contact and about, 375–1440 | Medium. Type, spacing and submission messages needed consistency. | Shared typography and form patterns, visible validation and explicit demo feedback. Recheck labels, invalid input and credit on these routes. |

For a new feature, run the documented browser smoke test, then repeat the narrow and wide visual checks. Test empty and long content, broken images, invalid input, back navigation and keyboard focus after closing the menu. Automated scans do not establish complete accessibility conformance.
