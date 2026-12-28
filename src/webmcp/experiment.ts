// Pure rules for the shopping experiment: tasks, modes, prompts, routes and grading.
// Kept free of React and storage so it can be unit tested.

// The demo is two runs: ui, then first. choice is an optional extra run.
export const modes = {
  ui: 'Without tools',
  choice: 'Own choice',
  first: 'With tools',
} as const;
export type Mode = keyof typeof modes;

// Shown in the bar at the top while a run is waiting or active. The prompts quote these.
export const runLabels: Record<Mode, string> = {
  ui: 'Run 1 of 2: without tools',
  first: 'Run 2 of 2: with tools',
  choice: 'Extra run: own choice',
};

const ids = {
  mouse: 'f6712e3b-8050-4841-bd64-f332a48f7566',
  cable: 'f99cafd2-bd40-4694-8b33-a6052f36b435',
  keyboard: 'fbf07ebe-9f9a-4895-8a16-567acbbeef4e',
};

export type Line = { id: string; quantity: number };
export const tasks = {
  quick: {
    label: 'Shorter task',
    text: 'Put one Gaming Mouse and one USB charger cable in the cart if together they cost less than $110.',
    expected: [
      { id: ids.mouse, quantity: 1 },
      { id: ids.cable, quantity: 1 },
    ],
    total: 105.98,
  },
  challenge: {
    label: 'Main task',
    text: 'Put two USB charger cables and one of the cheaper Wireless Keyboard in the cart if together they cost less than $170.',
    expected: [
      { id: ids.cable, quantity: 2 },
      { id: ids.keyboard, quantity: 1 },
    ],
    total: 167.97,
  },
} satisfies Record<string, { label: string; text: string; expected: Line[]; total: number }>;
export type TaskId = keyof typeof tasks;
export const taskIds: TaskId[] = ['challenge', 'quick'];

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

// One prompt for every assistant: it works in a tab that is already set up, and otherwise says
// where to go. The address opens the shop with the same task and run ready to start.
export function prompt(task: TaskId, mode: Mode, url: string) {
  const label = runLabels[mode];
  return `Do this shopping task in the Skretcher demo shop: ${tasks[task].text}

Use the browser you control. If a Skretcher tab is open and the bar at the top says "${label}", use that tab. Otherwise open ${url} and stay in that one tab. If the bar still does not say "${label}", or you cannot click on a live page, tell me and stop. Reading the page through web search or fetch is not enough.

Before starting, check that the cart is empty. Ask me before removing anything. Then click Start timer.

${modeLines[mode]}

Click Stop timer when the cart is ready, or if you get stuck. Do not check out. Report the time shown on the page, the cart total, which route you used and why. Never estimate a time.`;
}

export function shareUrl(origin: string, task: TaskId, mode: Mode) {
  return `${origin}/?demo=1&task=${task}&mode=${mode}`;
}

// Labels for runs saved before modes had names.
export function modeLabel(run: { mode?: Mode; enabled: boolean; required?: boolean }) {
  if (run.mode) return modes[run.mode];
  if (run.required) return 'Tools required';
  if (!run.enabled) return modes.ui;
  return run.required === undefined ? 'Tools on' : modes.choice;
}

export type Scored = {
  started: number;
  ms: number;
  mode?: Mode;
  task?: TaskId;
  verdict?: Verdict;
  route?: Route;
  calls: number;
  model: string;
  round?: number;
};

// What the assistant did, whatever it was asked to do. Runs saved before routes only have calls.
export function usedTools(run: Pick<Scored, 'route' | 'calls'>) {
  return run.route ? run.route === 'Tools' || run.route === 'Mixed' : run.calls > 0;
}

export type Speed = { ratio: number; kind: 'faster' | 'slower' | 'same' };
// How many times faster or slower the run with tools was. 1.0 after rounding counts as the same.
export function speed(withoutMs: number, withMs: number): Speed | undefined {
  if (withoutMs <= 0 || withMs <= 0) return undefined;
  const faster = withMs <= withoutMs;
  const ratio = Math.round((faster ? withoutMs / withMs : withMs / withoutMs) * 10) / 10;
  return { ratio, kind: ratio === 1 ? 'same' : faster ? 'faster' : 'slower' };
}

function fastest<T extends Scored>(runs: T[]) {
  return runs.reduce<T | undefined>((best, r) => (!best || r.ms < best.ms ? r : best), undefined);
}

// Compare the fastest correct run each way. Failed, outdated and idle runs never count.
export function compare(runs: Scored[]) {
  const correct = runs.filter((r) => r.verdict === 'pass');
  const tools = fastest(correct.filter(usedTools));
  const clicks = fastest(correct.filter((r) => !usedTools(r) && r.route !== 'None'));
  return tools && clicks ? speed(clicks.ms, tools.ms) : undefined;
}

// Times are only comparable within one assistant and one task. Unnamed runs stay with the round
// they were made in, so two different unnamed assistants are never compared.
export function groupRuns<T extends Scored>(runs: T[]) {
  const groups = new Map<string, { name: string; task?: TaskId; runs: T[] }>();
  for (const run of runs) {
    const name = run.model.trim();
    const key = JSON.stringify([name || (run.round ?? 'old'), !name, run.task]);
    const group = groups.get(key) ?? { name, task: run.task, runs: [] };
    group.runs.push(run);
    groups.set(key, group);
  }
  const failed = (r: Scored) => Number(r.verdict === 'fail');
  for (const group of groups.values())
    group.runs.sort((a, b) => failed(a) - failed(b) || a.ms - b.ms);
  return [...groups.values()];
}

// Count repeats but keep the order in which tools were first used.
export function countTools(names: string[]) {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count }));
}
export function toolList(names: string[]) {
  return countTools(names)
    .map(({ name, count }) => (count > 1 ? `${name} ×${count}` : name))
    .join(', ');
}

export function seconds(ms: number) {
  return (Math.round(ms / 100) / 10).toFixed(1) + ' s';
}
