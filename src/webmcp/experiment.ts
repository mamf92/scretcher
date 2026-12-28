// Pure rules for the shopping experiment: tasks, modes, prompts, routes and grading.
// Kept free of React and storage so it can be unit tested.

export const modes = {
  ui: 'UI only',
  choice: 'Free choice',
  first: 'Tools first',
} as const;
export type Mode = keyof typeof modes;

const ids = {
  mouse: 'f6712e3b-8050-4841-bd64-f332a48f7566',
  cable: 'f99cafd2-bd40-4694-8b33-a6052f36b435',
  keyboard: 'fbf07ebe-9f9a-4895-8a16-567acbbeef4e',
};

export type Line = { id: string; quantity: number };
export const tasks = {
  quick: {
    label: 'Quick',
    text: 'Put one Gaming Mouse and one USB charger cable in the cart if together they cost less than $110.',
    expected: [
      { id: ids.mouse, quantity: 1 },
      { id: ids.cable, quantity: 1 },
    ],
    total: 105.98,
  },
  challenge: {
    label: 'Challenge',
    text: 'Put two USB charger cables and one of the cheaper Wireless Keyboard in the cart if together they cost less than $170.',
    expected: [
      { id: ids.cable, quantity: 2 },
      { id: ids.keyboard, quantity: 1 },
    ],
    total: 167.97,
  },
} satisfies Record<string, { label: string; text: string; expected: Line[]; total: number }>;
export type TaskId = keyof typeof tasks;
export const taskIds = Object.keys(tasks) as TaskId[];

const cents = (n: number) => Math.round(n * 100);

// Sum the expected cart with live prices. Undefined while any price is unknown.
export function liveTotal(task: TaskId, prices: Record<string, number>) {
  let sum = 0;
  for (const { id, quantity } of tasks[task].expected) {
    if (prices[id] === undefined) return undefined;
    sum += cents(prices[id]) * quantity;
  }
  return sum / 100;
}
export function outdated(task: TaskId, prices: Record<string, number>) {
  const live = liveTotal(task, prices);
  return live !== undefined && cents(live) !== cents(tasks[task].total);
}

export type Verdict = 'pass' | 'fail' | 'outdated';
export function grade(task: TaskId, final: Line[], prices: Record<string, number>): Verdict {
  if (outdated(task, prices)) return 'outdated';
  const want = new Map(tasks[task].expected.map((l) => [l.id, l.quantity]));
  const got = final.filter((l) => l.quantity > 0);
  return got.length === want.size && got.every((l) => want.get(l.id) === l.quantity)
    ? 'pass'
    : 'fail';
}

export type Route = 'Tools' | 'UI' | 'Mixed' | 'None';
// Based only on what the page recorded between start and stop.
export function route(shoppingCalls: number, uiChanges: number): Route {
  if (shoppingCalls && uiChanges) return 'Mixed';
  if (shoppingCalls) return 'Tools';
  if (uiChanges) return 'UI';
  return 'None';
}

const modeLines: Record<Mode, string> = {
  ui: 'Use only the visible page: click, type and scroll. Do not use WebMCP tools or run JavaScript.',
  choice:
    "You can use the visible page, the shop's WebMCP tools, or both. The tools may be in your tool list or available through document.modelContext. Choose whichever route you think is best.",
  first:
    "Look for the shop's WebMCP tools first, in your tool list or through document.modelContext. Use them for the task where you can. If they are unavailable or fail, continue with the visible page and tell me what went wrong. Finish by checking the cart with get_cart if you can.",
};

export function prompt(task: TaskId, mode: Mode) {
  return `Do this shopping task on the Skretcher page: ${tasks[task].text}
Before starting, check that the cart is empty. Ask me before removing anything. Check that Run mode is set to ${modes[mode]}, then click Start timer.

${modeLines[mode]}

Click Stop timer when the cart is ready, or if you get stuck. Do not check out. Report the time from Recent runs, the cart total, which route you used and why. Never estimate a time.`;
}

// For an assistant that starts outside this tab and has to open the shop first.
export function appPrompt(task: TaskId, mode: Mode, url: string) {
  return `First open ${url} in a browser you can control, and stay in that one tab. Reading the page through web search or fetch is not enough. If you cannot click on a live page, tell me and stop. If the demo panel is closed, open it with the WebMCP demo button at the top. Check that Task is set to ${tasks[task].label}.

${prompt(task, mode)}`;
}

export function shareUrl(origin: string, task: TaskId, mode: Mode) {
  return `${origin}/?demo=1&task=${task}&mode=${mode}`;
}

// Labels for runs saved before modes had names.
export function modeLabel(run: { mode?: Mode; enabled: boolean; required?: boolean }) {
  if (run.mode) return modes[run.mode];
  if (run.required) return 'Tools required';
  if (!run.enabled) return 'UI only';
  return run.required === undefined ? 'Tools on' : 'Free choice';
}

export type Scored = { mode?: Mode; task?: TaskId; verdict?: Verdict; ms: number };
export type Row = {
  mode: Mode;
  runs: number;
  passed: number;
  best?: number;
  // Percent change against the fastest passed UI only run. Negative is faster.
  change?: number;
};
export function compare(history: Scored[], task: TaskId): Row[] {
  const rows = (Object.keys(modes) as Mode[]).map((mode) => {
    const runs = history.filter((r) => r.task === task && r.mode === mode);
    const passed = runs.filter((r) => r.verdict === 'pass');
    const best = passed.length ? Math.min(...passed.map((r) => r.ms)) : undefined;
    return { mode, runs: runs.length, passed: passed.length, best };
  });
  const base = rows[0].best;
  return rows.map((row) => ({
    ...row,
    change:
      row.mode !== 'ui' && base && row.best !== undefined
        ? Math.round(((row.best - base) / base) * 1000) / 10
        : undefined,
  }));
}
