// For an assistant that already controls the tab with the demo open.
export function tabPrompt(task: string) {
  return `Time yourself doing the same shopping task twice on this page: first without WebMCP tools, then with them.

Task
${task.trim()}

Run 1: WebMCP off
1. Start on the homepage with an empty cart. Ask me before removing items you did not add.
2. Set Run mode to UI only.
3. Click Start timer.
4. Do the task using only the visible page.
5. Click Stop timer.

Run 2: WebMCP on
1. Empty the cart and return to the homepage.
2. Set Run mode to Tools required.
3. Click Start timer.
4. Do the same task using only the WebMCP shopping tools. Finish by calling get_cart to check the total.
5. Click Stop timer.

Report both times from Recent runs, both cart totals and which run was faster. Stop the timer even if a run fails. If you cannot use the WebMCP tools, skip run 2 and tell me why. Never check out or make up a time.`;
}

// For an assistant that starts elsewhere and has to open the demo itself.
export function appPrompt(task: string, url: string) {
  return `Test how fast you can shop on Skretcher, a demo shop, with and without WebMCP tools. WebMCP lets a web page offer tools directly to an AI assistant. You will do one task twice and time each run with the timer on the page.

Before you start
- You need a browser you can control: one built in, one in the cloud or a connected browser extension. Reading the page through web search or fetch is not enough. If you cannot click on a live page, tell me and stop.
- Open ${url} and stay in that one tab. The timer, cart and results belong to it.
- If the demo panel is closed, open it with the WebMCP demo button at the top.
- Set the Shopping task field to the task below. Under Run settings, fill in Model or tester with your model name if you know it.

Task
${task.trim()}

Run 1: WebMCP off
1. Start on the homepage with an empty cart. Ask me before removing items you did not add.
2. Set Run mode to UI only.
3. Click Start timer.
4. Do the task using only the visible page controls. Check the cart and total.
5. Click Stop timer.
6. Note the time in milliseconds and the cart total from the newest entry under Recent runs.

Run 2: WebMCP on
1. Open the demo panel, choose Empty cart and confirm. Return to the homepage.
2. Set Run mode to Tools required.
3. Click Start timer.
4. Do the same task using only the native WebMCP tools on the page:
   - search_products with query finds products.
   - get_product looks one up if you need more detail.
   - set_cart_quantity with productId and quantity updates the cart.
   - get_cart checks the final total. Always call it last.
   Do not shop through the page, scripts or direct requests in this run.
5. Click Stop timer.
6. Note the time, cart total, number of shopping calls and whether the tool check passed.

If run 2 is not possible
The page may say WebMCP is unavailable, or you may have no way to call its tools. Skip run 2, leave its time blank and tell me which it was. Never replace it with a second UI run.

Report
Give me a table with your model name, run, success, time, cart total and shopping calls. If both runs succeeded with the same cart, add the percent time saved: 100 × (run 1 − run 2) / run 1. Add a sentence or two on how each run went, and mention that run 2 may benefit from practice.

Rules
Stop the timer even if a run fails. Use only times shown on the page and never estimate one. Never check out or place an order.`;
}
