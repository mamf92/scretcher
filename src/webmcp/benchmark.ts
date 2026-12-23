export function benchmarkPrompt(task: string, url: string) {
  return `Run a two-part shopping benchmark. Use an interactive browser and keep one tab throughout. Reuse the open Skretcher tab or open ${url}. If you cannot control a browser, report that and stop. Never simulate results or place an order.

Shopping task for both runs
${task.trim()}

Before timing, wait for Browser tools to finish checking. Enter your model name if known under Model or tester and set Shopping task to the exact task above. Use a fresh demo cart. If it contains unrelated items, ask before clearing them.

Run 1 — UI only
Switch Shopping tools off (UI only). Start from the homepage with an empty cart. Click Start timer. Use only visible page controls to complete the task and verify the cart and total. Click Stop timer. Expand the newest run under Recent runs and note the milliseconds, total and shopping call count.

Run 2 — WebMCP
If WebMCP is unavailable, report Run 2 as unsupported and leave its time blank. Otherwise turn Shopping tools on before timing. Wait for registration and check that you can actually invoke the shopping tools. If registration fails or you cannot access the tools, select the matching skip reason under Recent runs and stop without timing Run 2.
Use Empty cart and confirm removal of the Run 1 items. Return to the homepage in the same tab. Verify the cart is empty and Tools on is selected. Click Start timer. Repeat the identical task using native shopping tools such as search_products, set_cart_quantity and get_cart. Verify the total. Click Stop timer. Record the newest run. If a run fails, stop the timer and report the failure. Do not substitute UI shopping for missing tools.

Report both outcomes in a table with model, mode, success, recorded time, shopping calls and cart total. Include any compatibility limitation. Only if both tasks succeeded with matching carts and Run 2 used shopping tools, report percent time saved as 100 × (UI ms − WebMCP ms) / UI ms. Use only recorded times. Note that the second run can benefit from prior knowledge.`;
}
