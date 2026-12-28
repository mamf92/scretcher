import { create } from 'zustand';
import { z } from 'zod';
import { useCartStore, cartTotal } from '@/store/cartStore';
import { price } from '@/lib/pricing';
import { getProductById } from '@/components/features/products/services/product-service';
import { tool } from './register';
import { edits } from './edits';
import {
  grade,
  modeLabel,
  route,
  runLabels,
  tasks,
  toolList,
  type Mode,
  type TaskId,
} from './experiment';

const key = 'skretcher-timer-v1';
// Finished runs live here so every tab of this browser sees them. An assistant may work in its own tab.
export const runsKey = 'skretcher-runs-v1';
const modeId = z.enum(Object.keys(runLabels) as [Mode, ...Mode[]]);
const taskId = z.enum(Object.keys(tasks) as [TaskId, ...TaskId[]]);
const line = z.object({
  id: z.string(),
  title: z.string(),
  quantity: z.number().int(),
  unitPrice: z.number(),
});
const run = z.object({
  started: z.number(),
  enabled: z.boolean(),
  // Only runs saved as "Tools required" have this set to true.
  required: z.boolean().optional(),
  mode: modeId.optional(),
  task: taskId.optional(),
  model: z.string(),
  prompt: z.string(),
  calls: z.number().int(),
  // Shopping tools in the order they were called.
  tools: z.array(z.string()).optional(),
  // Groups the runs of one assistant until the next one is tested.
  round: z.number().optional(),
  uiChanges: z.number().int().optional(),
  toolChanges: z.number().int().optional(),
  initial: z.string(),
  toolBasket: z.string().optional(),
  verifiedBasket: z.string().optional(),
  mixed: z.boolean().optional(),
  source: z.enum(['button', 'tool']),
});
export const skipReasons = {
  unsupported: 'Browser unsupported',
  failed: 'Registration failed',
  inaccessible: 'Assistant cannot access tools',
} as const;
const result = run.extend({
  skippedWebMCP: z.enum(['unsupported', 'failed', 'inaccessible']).optional(),
  requirementMet: z.boolean().optional(),
  ms: z.number(),
  final: z.string(),
  finalCart: z.array(line).optional(),
  total: z.number().optional(),
  route: z.enum(['Tools', 'UI', 'Mixed', 'None']).optional(),
  verdict: z.enum(['pass', 'fail', 'outdated']).optional(),
  // Graded once live prices arrive, so an outdated task never counts as a pass.
  pendingGrade: z.boolean().optional(),
  stoppedBy: z.enum(['button', 'tool']),
  available: z.boolean(),
});
export type Run = z.infer<typeof result>;
export const session = z.object({
  open: z.boolean(),
  enabled: z.boolean(),
  required: z.boolean().optional(),
  mode: modeId.optional(),
  task: taskId.optional(),
  model: z.string(),
  prompt: z.string(),
  // A prompt was copied and its run has not started yet.
  waiting: z.boolean().optional(),
  active: run.nullable(),
  // Older sessions kept their runs here. They now move to the shared list.
  history: z.array(result).default([]),
});
const shared = z.object({ round: z.number(), model: z.string(), runs: z.array(result) });
type Shared = z.infer<typeof shared>;
type Session = z.infer<typeof session> & { mode: Mode; task: TaskId };
type Status = 'checking' | 'unavailable' | 'failed' | 'ready' | 'off';
const defaults: Session = {
  open: false,
  enabled: false,
  mode: 'ui',
  task: 'challenge',
  model: '',
  prompt: '',
  waiting: false,
  active: null,
  history: [],
};
type Live = {
  loaded: boolean;
  round: number;
  expanded: boolean;
  shop: Status;
  timer: Status;
  // Live catalogue prices for the task products, used to spot an outdated task.
  prices: Record<string, number>;
  pricesReady: boolean;
  announcement: string;
  // This tab copied the prompt, rather than being opened by an assistant.
  copied: boolean;
};
export const useDemo = create<Session & Live>(() => ({
  ...defaults,
  loaded: false,
  round: 0,
  expanded: false,
  shop: 'checking',
  timer: 'checking',
  prices: {},
  pricesReady: false,
  announcement: '',
  copied: false,
}));
// The last write to shared storage failed, so this tab keeps the runs itself.
let unsaved = false;
export function update(patch: Partial<Session> & Partial<Live>) {
  useDemo.setState(patch);
  try {
    const state = session.parse(useDemo.getState());
    sessionStorage.setItem(key, JSON.stringify(unsaved ? state : { ...state, history: [] }));
  } catch {
    /* Storage is optional. */
  }
}

function readShared(): Shared | undefined {
  try {
    return shared.parse(JSON.parse(localStorage.getItem(runsKey) ?? 'null'));
  } catch {
    return undefined;
  }
}
function currentShared(): Shared {
  const { round, model, history } = useDemo.getState();
  return { round, model, runs: history };
}
function mergeRuns(own: Shared['runs'], saved: Shared['runs']) {
  const rest = saved.filter((r) => !own.some((o) => o.started === r.started));
  return [...own, ...rest].sort((a, b) => b.started - a.started).slice(0, 30);
}
// Edit the newest saved copy, so two open tabs do not overwrite each other's runs.
function edit(change: (saved: Shared) => Partial<Shared>) {
  const store = readShared();
  const own = currentShared();
  const saved =
    store && !unsaved ? store : { ...own, runs: mergeRuns(own.runs, store?.runs ?? []) };
  const next = { ...saved, ...change(saved) };
  next.runs = next.runs.slice(0, 30);
  try {
    localStorage.setItem(runsKey, JSON.stringify(next));
    unsaved = false;
  } catch {
    unsaved = true;
  }
  update({ round: next.round, model: next.model, history: next.runs });
}
export function nameAssistant(name: string) {
  const model = name.trim();
  edit(({ round, runs }) => ({
    model,
    runs: runs.map((r) => (r.round === round ? { ...r, model } : r)),
  }));
}
export function nextAssistant() {
  edit(() => ({ round: Date.now(), model: '' }));
}
export function clearRuns() {
  edit(() => ({ round: Date.now(), model: '', runs: [] }));
}
// Another tab saved a run, a name or a change to the cart.
export function syncTabs(event: Pick<StorageEvent, 'key'>) {
  const { active, waiting, mode, history } = useDemo.getState();
  if (event.key === 'cart-storage' && !active) void useCartStore.persist.rehydrate();
  if (event.key !== runsKey) return;
  const saved = readShared();
  if (!saved) return;
  const known = new Set(history.map((r) => r.started));
  const fresh = saved.runs.some((r) => r.mode === mode && !known.has(r.started));
  update({
    round: saved.round,
    model: saved.model,
    history: unsaved ? mergeRuns(history, saved.runs) : saved.runs,
    // The run this tab was waiting for finished elsewhere, so show its result.
    ...(waiting && fresh ? { waiting: false, expanded: true } : {}),
  });
}
// Older saved sessions only know enabled and required.
export function savedMode(s: { mode?: Mode; enabled: boolean; required?: boolean }): Mode {
  return s.mode ?? (!s.enabled ? 'ui' : s.required ? 'first' : 'choice');
}
export function setMode(mode: Mode) {
  update({ mode, enabled: mode !== 'ui', required: false });
}
// Put this tab on standby for the run whose prompt was just copied.
export function prepare(mode: Mode) {
  setMode(mode);
  update({
    waiting: true,
    copied: true,
    expanded: false,
    announcement: 'Prompt copied. ' + runLabels[mode] + ' is ready to start.',
  });
}
export function hydrate() {
  if (useDemo.getState().loaded) return;
  let saved: z.infer<typeof session> = defaults;
  try {
    saved = session.parse(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
  } catch {
    /* First visit or unavailable storage. */
  }
  const params = new URLSearchParams(location.search);
  const launch = params.get('demo') === '1';
  const supported = Boolean(
    (document as Document & { modelContext?: { registerTool?: unknown } }).modelContext
      ?.registerTool,
  );
  const asked = modeId.safeParse(params.get('mode'));
  // Reloading keeps where this tab was. Only a newly opened link sets up its run.
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const opened = launch && !(navigation?.type === 'reload' && saved.open);
  // Ordinary visits keep the shop's tools on. A demo link starts without tools unless it names a mode.
  let mode: Mode = saved.open ? savedMode(saved) : launch ? 'ui' : 'choice';
  if (opened && asked.success && !saved.active) mode = asked.data;
  if (!supported) mode = 'ui';
  const task = taskId.safeParse(opened ? params.get('task') : undefined);
  // A link that names a run comes from a copied prompt, so go straight to Start timer.
  const ready = opened && asked.success && !saved.active && mode === asked.data;
  const waiting = ready || (!opened && !!saved.waiting && !saved.active);
  const store = readShared();
  useDemo.setState({
    ...saved,
    round: store?.round ?? 0,
    model: store?.model ?? '',
    history: mergeRuns(saved.history, store?.runs ?? []),
    mode,
    // A running trial keeps its own task, whatever the link says.
    task: saved.active?.task ?? (task.success ? task.data : (saved.task ?? 'challenge')),
    enabled: mode !== 'ui',
    required: false,
    loaded: true,
    open: saved.open || launch,
    waiting,
    expanded: launch && !waiting && !saved.active,
  });
  // Runs from an older version, or from when shared storage was full.
  if (saved.history.length) edit(() => ({ runs: useDemo.getState().history }));
  else update({});
}
export async function loadPrices() {
  const wanted = new Set(Object.values(tasks).flatMap((t) => t.expected.map((l) => l.id)));
  const prices: Record<string, number> = {};
  await Promise.all(
    [...wanted].map(async (id) => {
      try {
        prices[id] = price((await getProductById(id)).data);
      } catch {
        /* Without a live price the task is graded as written. */
      }
    }),
  );
  useDemo.setState({ prices, pricesReady: true });
  const { history } = useDemo.getState();
  if (history.some((r) => r.pendingGrade))
    edit(({ runs }) => ({
      runs: runs.map((r) =>
        r.pendingGrade && r.task && r.finalCart
          ? { ...r, pendingGrade: undefined, verdict: grade(r.task, r.finalCart, prices) }
          : r,
      ),
    }));
}
function basket(items = useCartStore.getState().items) {
  return JSON.stringify(items.map((i) => [i.id, i.quantity]).sort());
}

// Cart edits made while a run is active and not by a shopping tool came through the page.
let unsubscribe: (() => void) | undefined;
function watchCart() {
  unsubscribe?.();
  unsubscribe = useCartStore.subscribe((state, before) => {
    const { active } = useDemo.getState();
    if (!active || edits.tool || basket(state.items) === basket(before.items)) return;
    update({ active: { ...active, uiChanges: (active.uiChanges ?? 0) + 1 } });
  });
}
export function resumeWatch() {
  if (useDemo.getState().active) watchCart();
}

export const verdictLabel = {
  pass: 'Correct items',
  fail: 'Wrong items',
  outdated: 'Prices changed',
} as const;

type Source = 'button' | 'tool';
export function start(source: Source) {
  const { enabled, mode, task, model, round, active, shop, timer } = useDemo.getState();
  if (active) return { running: true, started: active.started };
  if (timer === 'checking' || shop === 'checking') return { error: 'Checking browser support.' };
  if (enabled && shop !== 'ready')
    return {
      error:
        'Shopping tools unavailable in this browser. Only the run without tools can start here.',
    };
  const started = Date.now();
  const emptyCart = !useCartStore.getState().items.length;
  update({
    expanded: false,
    waiting: false,
    announcement: 'Timer started. ' + runLabels[mode] + '.',
    active: {
      started,
      enabled,
      mode,
      task,
      model,
      prompt: tasks[task].text,
      calls: 0,
      tools: [],
      round,
      uiChanges: 0,
      toolChanges: 0,
      initial: basket(),
      source,
    },
  });
  watchCart();
  return {
    running: true,
    started,
    mode: runLabels[mode],
    shoppingTools: enabled,
    ...(emptyCart ? {} : { warning: 'The cart was not empty when the timer started.' }),
  };
}
export function stop(source: Source) {
  const { active, shop, timer, prices, pricesReady } = useDemo.getState();
  if (!active) return { running: false };
  unsubscribe?.();
  unsubscribe = undefined;
  const ms = Math.max(0, Date.now() - active.started);
  const { items } = useCartStore.getState();
  const finalCart = items.map((i) => ({
    id: i.id,
    title: i.title,
    quantity: i.quantity,
    unitPrice: price(i),
  }));
  const way = route(active.calls, active.uiChanges ?? 0);
  const pendingGrade = !!active.task && !pricesReady;
  const verdict = active.task && pricesReady ? grade(active.task, finalCart, prices) : undefined;
  const done: Run = {
    ...active,
    skippedWebMCP:
      !active.enabled && timer === 'unavailable' ? ('unsupported' as const) : undefined,
    ms,
    final: basket(),
    finalCart,
    total: cartTotal(items),
    route: way,
    verdict,
    pendingGrade: pendingGrade || undefined,
    stoppedBy: source,
    available: !active.enabled || shop === 'ready',
  };
  update({
    active: null,
    expanded: true,
    announcement: `Timer stopped at ${(ms / 1000).toFixed(1)} seconds. ${
      verdict
        ? verdictLabel[verdict] + '. '
        : pendingGrade
          ? 'Checking the cart against live prices. '
          : ''
    }Route: ${way}.`,
  });
  edit(({ runs }) => ({ runs: [done, ...runs] }));
  return {
    running: false,
    elapsedMs: ms,
    mode: modeLabel(done),
    shoppingCalls: done.calls,
    toolsUsed: toolList(done.tools ?? []) || 'none',
    uiCartChanges: done.uiChanges,
    route: way,
    total: done.total,
    result: verdict,
  };
}
export function recordEdit() {
  const { active } = useDemo.getState();
  if (!active) return;
  update({ active: { ...active, toolChanges: (active.toolChanges ?? 0) + 1 } });
}
export function countCall(name: string) {
  const { active } = useDemo.getState();
  if (!active) return;
  update({
    active: { ...active, calls: active.calls + 1, tools: [...(active.tools ?? []), name] },
  });
}
export const timerTools = [
  tool(
    'start_timer',
    'Start timing the shopping task in this tab. Call once before shopping. Repeats keep the original start time.',
    z.strictObject({}),
    false,
    () => start('tool'),
  ),
  tool(
    'stop_timer',
    'Stop timing after the task. Returns elapsed milliseconds, shopping tool calls, the route and whether the cart matched the task. Does not submit an order.',
    z.strictObject({}),
    false,
    () => stop('tool'),
  ),
];
export function cartInfo() {
  const { items } = useCartStore.getState();
  return {
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: cartTotal(items),
  };
}
