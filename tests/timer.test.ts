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
  nameAssistant,
  nextAssistant,
  prepare,
  runsKey,
  syncTabs,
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
    waiting: false,
    round: 0,
    model: '',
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
  countCall('set_cart_quantity');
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
  assert.deepEqual(run.tools, ['set_cart_quantity']);
  assert.equal(done.toolsUsed, 'set_cart_quantity');
});

test('timer calls and edits after stop are not counted', () => {
  start('tool');
  const done = stop('tool');
  assert.equal(done.route, 'None');
  assert.equal(done.result, 'fail');
  useCartStore.getState().addItem(cable, 1);
  countCall('get_cart');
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
  assert.equal(done.mode, 'Without tools');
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
  assert.equal(useDemo.getState().active?.task, 'challenge');
  hydrate();
  assert.equal(useDemo.getState().task, 'challenge');
  stop('button');
  delete g.sessionStorage;
  delete g.location;
  delete g.document;
});

// A minimal browser: enough storage and address for hydrate and syncTabs.
function browser(search: string, webmcp = true) {
  const make = () => {
    const store = new Map<string, string>();
    return {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
  };
  const g = globalThis as Record<string, unknown>;
  const keys = ['sessionStorage', 'localStorage', 'location', 'document'];
  const before = keys.map((k) => Object.getOwnPropertyDescriptor(g, k));
  const set = (k: string, value: unknown) =>
    Object.defineProperty(g, k, { value, configurable: true, writable: true });
  set('sessionStorage', make());
  set('localStorage', make());
  set('location', { search });
  set('document', webmcp ? { modelContext: { registerTool() {} } } : {});
  return {
    newTab(next: string) {
      set('sessionStorage', make());
      set('location', { search: next });
      useDemo.setState({ loaded: false, history: [], round: 0, model: '' });
      hydrate();
    },
    restore() {
      keys.forEach((k, i) => {
        if (before[i]) Object.defineProperty(g, k, before[i]);
        else delete g[k];
      });
    },
  };
}

test('a prompt link is ready to start, a plain demo link shows the steps', () => {
  const env = browser('');
  try {
    env.newTab('?demo=1&task=quick&mode=first');
    let s = useDemo.getState();
    assert.deepEqual([s.waiting, s.expanded, s.mode, s.task], [true, false, 'first', 'quick']);
    env.newTab('?demo=1');
    s = useDemo.getState();
    assert.deepEqual([s.waiting, s.expanded, s.mode, s.task], [false, true, 'ui', 'challenge']);
  } finally {
    env.restore();
  }
});

test('a tools link without WebMCP support does not offer a mislabelled run', () => {
  const env = browser('', false);
  try {
    env.newTab('?demo=1&mode=first');
    const s = useDemo.getState();
    assert.deepEqual([s.waiting, s.expanded, s.mode], [false, true, 'ui']);
  } finally {
    env.restore();
  }
});

test('runs are shared between tabs and a waiting tab shows the result', (t) => {
  // Runs are told apart by their start time, so the two must not start in the same millisecond.
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const env = browser('');
  try {
    env.newTab('?demo=1');
    setMode('ui');
    start('button');
    stop('button');
    // The assistant's own tab sees the first run.
    env.newTab('?demo=1&mode=first');
    assert.equal(useDemo.getState().history.length, 1);
    useDemo.setState({ shop: 'ready', timer: 'ready' });
    t.mock.timers.tick(1000);
    start('tool');
    stop('tool');
    const saved = useDemo.getState().history;
    assert.equal(saved.length, 2);
    // The visitor's tab was still waiting for run 2.
    useDemo.setState({ history: saved.slice(1) });
    prepare('first');
    syncTabs({ key: runsKey });
    const s = useDemo.getState();
    assert.deepEqual([s.waiting, s.expanded, s.history.length], [false, true, 2]);
  } finally {
    env.restore();
  }
});

test('naming applies to the current round only', () => {
  start('button');
  stop('button');
  nameAssistant(' Opus 5.6 ');
  nextAssistant();
  start('button');
  stop('button');
  assert.deepEqual(
    useDemo.getState().history.map((r) => r.model),
    ['', 'Opus 5.6'],
  );
});

test('runs survive a reload when shared storage is full', () => {
  const env = browser('?demo=1&mode=ui');
  try {
    hydrate();
    const g = globalThis as unknown as {
      localStorage: { setItem: (k: string, v: string) => void };
    };
    const write = g.localStorage.setItem;
    const run = () => {
      useDemo.setState({ shop: 'ready', timer: 'ready' });
      start('button');
      stop('button');
    };
    const reload = () => {
      useDemo.setState({ loaded: false, history: [], round: 0, model: '' });
      hydrate();
    };
    g.localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    run();
    reload();
    assert.equal(useDemo.getState().history.length, 1);
    // Once there is room again, the kept run is shared too.
    g.localStorage.setItem = write;
    reload();
    env.newTab('?demo=1');
    assert.equal(useDemo.getState().history.length, 1);
  } finally {
    env.restore();
  }
});
