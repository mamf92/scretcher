import { create } from 'zustand';
import { z } from 'zod';
import { useCartStore, cartTotal } from '@/store/cartStore';
import { price } from '@/lib/pricing';
import { getProductById } from '@/components/features/products/services/product-service';
import { tool } from './register';
import { edits } from './edits';
import { grade, modeLabel, modes, route, tasks, type Mode, type TaskId } from './experiment';

const key = 'skretcher-timer-v1';
const modeId = z.enum(Object.keys(modes) as [Mode, ...Mode[]]);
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
  active: run.nullable(),
  history: z.array(result),
});
type Session = z.infer<typeof session> & { mode: Mode; task: TaskId };
type Status = 'checking' | 'unavailable' | 'failed' | 'ready' | 'off';
const defaults: Session = {
  open: false,
  enabled: false,
  mode: 'ui',
  task: 'quick',
  model: '',
  prompt: '',
  active: null,
  history: [],
};
type Live = {
  loaded: boolean;
  expanded: boolean;
  shop: Status;
  timer: Status;
  // Live catalogue prices for the task products, used to spot an outdated task.
  prices: Record<string, number>;
  pricesReady: boolean;
  announcement: string;
};
export const useDemo = create<Session & Live>(() => ({
  ...defaults,
  loaded: false,
  expanded: false,
  shop: 'checking',
  timer: 'checking',
  prices: {},
  pricesReady: false,
  announcement: '',
}));
export function update(patch: Partial<Session> & Partial<Live>) {
  useDemo.setState(patch);
  try {
    sessionStorage.setItem(key, JSON.stringify(session.parse(useDemo.getState())));
  } catch {
    /* Storage is optional. */
  }
}
// Older saved sessions only know enabled and required.
export function savedMode(s: { mode?: Mode; enabled: boolean; required?: boolean }): Mode {
  return s.mode ?? (!s.enabled ? 'ui' : s.required ? 'first' : 'choice');
}
export function setMode(mode: Mode) {
  update({ mode, enabled: mode !== 'ui', required: false });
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
  // Ordinary visits keep the shop's tools on. A demo link starts in UI only unless it names a mode.
  let mode: Mode = saved.open ? savedMode(saved) : launch ? 'ui' : 'choice';
  if (launch && asked.success && !saved.active) mode = asked.data;
  if (!supported) mode = 'ui';
  const task = taskId.safeParse(params.get('task'));
  useDemo.setState({
    ...saved,
    mode,
    // A running trial keeps its own task, whatever the link says.
    task: saved.active?.task ?? (task.success ? task.data : (saved.task ?? 'quick')),
    enabled: mode !== 'ui',
    required: false,
    loaded: true,
    open: saved.open || launch,
    expanded: launch && !saved.active,
  });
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
    update({
      history: history.map((r) =>
        r.pendingGrade && r.task && r.finalCart
          ? { ...r, pendingGrade: undefined, verdict: grade(r.task, r.finalCart, prices) }
          : r,
      ),
    });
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

type Source = 'button' | 'tool';
export function start(source: Source) {
  const { enabled, mode, task, model, active, shop, timer } = useDemo.getState();
  if (active) return { running: true, started: active.started };
  if (timer === 'checking' || shop === 'checking') return { error: 'Checking browser support.' };
  if (enabled && shop !== 'ready')
    return { error: 'Shopping tools unavailable. Select UI only before starting.' };
  const started = Date.now();
  const emptyCart = !useCartStore.getState().items.length;
  update({
    expanded: false,
    announcement: 'Timer started in ' + modes[mode] + '.',
    active: {
      started,
      enabled,
      mode,
      task,
      model,
      prompt: tasks[task].text,
      calls: 0,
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
    mode: modes[mode],
    shoppingTools: enabled,
    ...(emptyCart ? {} : { warning: 'The cart was not empty when the timer started.' }),
  };
}
export function stop(source: Source) {
  const { active, history, shop, timer, prices, pricesReady } = useDemo.getState();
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
  const verdictText = { pass: 'Passed', fail: 'Failed', outdated: 'Task outdated' };
  update({
    active: null,
    expanded: true,
    history: [done, ...history].slice(0, 30),
    announcement: `Timer stopped at ${(ms / 1000).toFixed(1)} seconds. ${
      verdict
        ? verdictText[verdict] + '. '
        : pendingGrade
          ? 'Checking the cart against live prices. '
          : ''
    }Route: ${way}.`,
  });
  return {
    running: false,
    elapsedMs: ms,
    mode: modeLabel(done),
    shoppingCalls: done.calls,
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
export function countCall() {
  const { active } = useDemo.getState();
  if (!active) return;
  update({ active: { ...active, calls: active.calls + 1 } });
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
    signature: basket(),
  };
}
