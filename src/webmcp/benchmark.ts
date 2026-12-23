export function benchmarkPrompt(task: string, url: string) {
  return `Use an interactive browser to benchmark Skretcher. Reuse the open tab or open ${url}. Stay in one tab. If browser control is unavailable, report that and stop. Never check out, place orders or invent times.

Shopping task
${task.trim()}

Set Shopping task to the text above. Under Run settings, fill in Model or tester only if blank and you know your name. Leave any existing label alone. Ask before clearing unrelated items.

For each run, return to the homepage with an empty cart (use Empty cart and confirm to remove your previous test items). Select the named Run mode before timing. Click Start timer, complete the identical task, verify the cart and total, then click Stop timer even on failure. Read the newest result under Recent runs. Record the time in milliseconds, total and shopping call count before resetting.

Run 1 — UI only
Shop using visible page controls only.

Run 2 — Free choice
Choose whichever shopping method you prefer. UI alone is valid. Record what you actually used.

Run 3 — Tools required
Shop exclusively through native WebMCP tools. Use search_products with query to find products, get_product if needed, set_cart_quantity with productId and absolute quantity to update the cart, and get_cart to verify the final total. Always call get_cart before stopping. No UI shopping, direct requests or scripts.

If the browser reports WebMCP unavailable or tool registration fails, skip both tool-enabled modes, report the reason and leave their times blank. If tools are registered but inaccessible to you, you may still use the UI in Free choice. Mark Tools required as skipped using the assistant access option under Recent runs. Never substitute a UI run for Tools required.

Report a table with model, mode, method used, task success, elapsed time, shopping calls and total. Flag incomplete runs. For successful matching carts only, report percent time saved against UI as 100 × (UI ms − run ms) / UI ms. Mention that later runs can benefit from prior knowledge.`;
}
