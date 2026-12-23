import { create } from 'zustand';
import { z } from 'zod';
import { useCartStore, cartTotal } from '@/store/cartStore';
import { tool } from './register';

const key = 'skretcher-timer-v1';
const sample =
  'Put one Gaming Mouse and one USB charger cable in the cart if together they cost less than $110. Report the total. Stop before checkout.';
const run = z.object({
  started: z.number(),
  enabled: z.boolean(),
  required: z.boolean().optional(),
  model: z.string(),
  prompt: z.string(),
  calls: z.number().int(),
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
  stoppedBy: z.enum(['button', 'tool']),
  available: z.boolean(),
});
const session = z.object({
  open: z.boolean(),
  enabled: z.boolean(),
  required: z.boolean().optional(),
  model: z.string(),
  prompt: z.string(),
  active: run.nullable(),
  history: z.array(result),
});
type Session = z.infer<typeof session>;
type Status = 'checking' | 'unavailable' | 'failed' | 'ready' | 'off';
const defaults: Session = {
  open: false,
  enabled: true,
  model: '',
  prompt: sample,
  active: null,
  history: [],
};
export const useDemo = create<
  Session & { loaded: boolean; expanded: boolean; shop: Status; timer: Status }
>(() => ({ ...defaults, loaded: false, expanded: false, shop: 'checking', timer: 'checking' }));
export function update(patch: Partial<Session> & { expanded?: boolean }) {
  useDemo.setState(patch);
  try {
    sessionStorage.setItem(key, JSON.stringify(session.parse(useDemo.getState())));
  } catch {
    /* Storage is optional. */
  }
}
export function hydrate() {
  if (useDemo.getState().loaded) return;
  let saved = defaults;
  try {
    saved = session.parse(JSON.parse(sessionStorage.getItem(key) ?? 'null'));
  } catch {
    /* First visit or unavailable storage. */
  }
  const launch = new URLSearchParams(location.search).get('demo') === '1';
  useDemo.setState({
    ...saved,
    enabled:
      (!launch || saved.open) &&
      saved.enabled &&
      Boolean(
        (document as Document & { modelContext?: { registerTool?: unknown } }).modelContext
          ?.registerTool,
      ),
    loaded: true,
    open: saved.open || launch,
    expanded: launch && !saved.active,
  });
}
function basket(items = useCartStore.getState().items) {
  return JSON.stringify(items.map((i) => [i.id, i.quantity]).sort());
}
type Source = 'button' | 'tool';
export function start(source: Source) {
  const { enabled, required, model, prompt, active, shop, timer } = useDemo.getState();
  if (active) return { running: true, started: active.started };
  if (timer === 'checking' || shop === 'checking') return { error: 'Checking browser support.' };
  if (enabled && shop !== 'ready')
    return { error: 'Shopping tools unavailable. Select UI only before starting.' };
  const started = Date.now();
  update({
    expanded: false,
    active: {
      started,
      enabled,
      required: enabled && !!required,
      model,
      prompt,
      calls: 0,
      initial: basket(),
      source,
    },
  });
  return { running: true, started, shoppingTools: enabled };
}
export function stop(source: Source) {
  const { active, history, shop, timer } = useDemo.getState();
  if (!active) return { running: false };
  const ms = Math.max(0, Date.now() - active.started);
  const done = {
    ...active,
    skippedWebMCP:
      !active.enabled && timer === 'unavailable' ? ('unsupported' as const) : undefined,
    ms,
    final: basket(),
    requirementMet: active.required
      ? shop === 'ready' &&
        !active.mixed &&
        active.verifiedBasket === basket() &&
        (active.toolBasket ?? active.initial) === basket()
      : undefined,
    stoppedBy: source,
    available: !active.enabled || shop === 'ready',
  };
  update({ active: null, expanded: true, history: [done, ...history].slice(0, 10) });
  return {
    running: false,
    elapsedMs: ms,
    shoppingCalls: done.calls,
    shoppingTools: done.enabled,
    requirementMet: done.requirementMet,
  };
}
export function recordEdit({ before, after }: import('./actions').CartChange) {
  const { active } = useDemo.getState();
  if (!active?.required) return;
  update({
    active: {
      ...active,
      verifiedBasket: undefined,
      mixed: active.mixed || basket(before) !== (active.toolBasket ?? active.initial),
      toolBasket: basket(after),
    },
  });
}
export function countCall(name: string) {
  const { active } = useDemo.getState();
  if (!active) return;
  update({ active: { ...active, calls: active.calls + 1 } });
  if (active.required && name === 'get_cart') {
    const snapshot = basket();
    return () => {
      const latest = useDemo.getState().active;
      if (latest?.started === active.started && snapshot === basket())
        update({ active: { ...latest, verifiedBasket: snapshot } });
    };
  }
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
    'Stop timing after the task and return elapsed milliseconds and shopping tool calls. Does not submit an order.',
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
