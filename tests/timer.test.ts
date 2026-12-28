import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  hydrate,
  loadPrices,
  useDemo,
  start,
  stop,
  session,
  savedMode,
  setMode,
  update,
  countCall,
} from '@/webmcp/timer';
import { cartActions } from '@/webmcp/actions';
import { useCartStore } from '@/store/cartStore';

const cable = {
  id: 'f99cafd2-bd40-4694-8b33-a6052f36b435',
  title: 'USB charger cable',
  price: 45.99,
  discountedPrice: 45.99,
  tags: ['electronics'],
  image: { url: '', alt: '' },
  description: 'Cable',
  rating: 4,
  reviews: [],
};
const mouse = {
  ...cable,
  id: 'f6712e3b-8050-4841-bd64-f332a48f7566',
  title: 'Gaming Mouse',
  price: 79.99,
  discountedPrice: 59.99,
};

beforeEach(() => {
  useCartStore.setState({ items: [], orderSummary: [] });
  useDemo.setState({
    active: null,
    history: [],
    shop: 'ready',
    timer: 'ready',
    prices: {},
    pricesReady: true,
    task: 'quick',
  });
  setMode('choice');
});

test('page edits count as UI and tool edits do not', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: mouse }));
  const [set] = cartActions(() => {});
  assert.equal(start('button').running, true);
  countCall();
  await set.execute({ productId: mouse.id, quantity: 1 });
  useCartStore.getState().addItem(cable, 1);
  const done = stop('button');
  assert.equal(done.shoppingCalls, 1);
  assert.equal(done.uiCartChanges, 1);
  assert.equal(done.route, 'Mixed');
  assert.equal(done.result, 'pass');
  assert.equal(done.total, 105.98);
  const [run] = useDemo.getState().history;
  assert.equal(run.mode, 'choice');
  assert.equal(run.task, 'quick');
  assert.equal(run.finalCart?.length, 2);
});

test('timer calls and edits after stop are not counted', () => {
  start('tool');
  const done = stop('tool');
  assert.equal(done.route, 'None');
  assert.equal(done.result, 'fail');
  useCartStore.getState().addItem(cable, 1);
  countCall();
  assert.equal(useDemo.getState().history[0].uiChanges, 0);
  assert.equal(useDemo.getState().history[0].calls, 0);
});

test('UI only route and a warning for a cart that is not empty', () => {
  setMode('ui');
  useCartStore.getState().addItem(cable, 1);
  const started = start('button');
  assert.ok('warning' in started);
  useCartStore.getState().addItem(mouse, 1);
  const done = stop('button');
  assert.equal(done.route, 'UI');
  assert.equal(done.mode, 'UI only');
  assert.equal(done.result, 'pass');
});

test('tool modes need registered shopping tools', () => {
  useDemo.setState({ shop: 'failed' });
  setMode('first');
  assert.ok('error' in start('button'));
  setMode('ui');
  assert.equal(start('button').running, true);
  stop('button');
});

test('outdated prices flag the task instead of failing', () => {
  useDemo.setState({ prices: { [cable.id]: 50, [mouse.id]: 59.99 } });
  start('button');
  assert.equal(stop('button').result, 'outdated');
});

test('sessions and runs saved before modes still load', () => {
  const old = {
    open: true,
    enabled: true,
    required: true,
    model: 'Old',
    prompt: 'Put one Gaming Mouse…',
    active: null,
    history: [
      {
        started: 1,
        enabled: true,
        required: true,
        model: 'Old',
        prompt: 'x',
        calls: 3,
        initial: '[]',
        source: 'tool',
        ms: 9000,
        final: '[]',
        stoppedBy: 'tool',
        available: true,
        requirementMet: true,
      },
    ],
  };
  const parsed = session.parse(old);
  assert.equal(parsed.history[0].required, true);
  assert.equal(savedMode(parsed), 'first');
  assert.equal(savedMode({ enabled: true, required: false }), 'choice');
  assert.equal(savedMode({ enabled: false }), 'ui');
  update({ history: parsed.history });
  start('button');
  stop('button');
  assert.equal(useDemo.getState().history.length, 2);
});

test('a run stopped before prices load is graded when they arrive', async (t) => {
  useDemo.setState({ pricesReady: false });
  start('button');
  useCartStore.getState().addItem(cable, 1);
  useCartStore.getState().addItem(mouse, 1);
  const done = stop('button');
  assert.equal(done.result, undefined);
  assert.equal(useDemo.getState().history[0].pendingGrade, true);
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const id = String(url).split('/').pop();
    const item = [cable, mouse].find((p) => p.id === id);
    return item
      ? Response.json({
          data: item === cable ? { ...cable, price: 50, discountedPrice: 50 } : item,
        })
      : new Response('{}', { status: 404 });
  });
  await loadPrices();
  const [run] = useDemo.getState().history;
  assert.equal(run.pendingGrade, undefined);
  assert.equal(run.verdict, 'outdated');
});

test('a reload during a run keeps its task over the link', () => {
  const store = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  g.location = { search: '?demo=1&task=quick&mode=ui' };
  g.document = {};
  update({ task: 'challenge', open: true });
  start('button');
  useDemo.setState({ loaded: false, task: 'quick' });
  hydrate();
  assert.equal(useDemo.getState().task, 'challenge');
  stop('button');
  delete g.sessionStorage;
  delete g.location;
  delete g.document;
});
