import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compare,
  countTools,
  grade,
  groupRuns,
  liveTotal,
  modeLabel,
  outdated,
  prompt,
  route,
  runLabels,
  seconds,
  shareUrl,
  speed,
  tasks,
  toolList,
  type Scored,
} from '@/webmcp/experiment';

const prices = {
  'f6712e3b-8050-4841-bd64-f332a48f7566': 59.99,
  'f99cafd2-bd40-4694-8b33-a6052f36b435': 45.99,
  'fbf07ebe-9f9a-4895-8a16-567acbbeef4e': 75.99,
};

test('expected totals match the live catalogue prices', () => {
  assert.equal(liveTotal('quick', prices), tasks.quick.total);
  assert.equal(liveTotal('challenge', prices), tasks.challenge.total);
  assert.equal(liveTotal('quick', {}), undefined);
  assert.equal(outdated('quick', {}), false);
  assert.equal(
    outdated('challenge', { ...prices, 'f99cafd2-bd40-4694-8b33-a6052f36b435': 50 }),
    true,
  );
});

test('cart check passes only the exact expected cart', () => {
  const cable = 'f99cafd2-bd40-4694-8b33-a6052f36b435';
  const cheap = 'fbf07ebe-9f9a-4895-8a16-567acbbeef4e';
  const dear = 'f5d453d1-e811-4225-81ac-cee54ef0384b';
  const right = [
    { id: cable, quantity: 2 },
    { id: cheap, quantity: 1 },
  ];
  assert.equal(grade('challenge', right, prices), 'pass');
  assert.equal(grade('challenge', [...right].reverse(), {}), 'pass');
  assert.equal(
    grade(
      'challenge',
      [
        { id: cable, quantity: 2 },
        { id: dear, quantity: 1 },
      ],
      prices,
    ),
    'fail',
  );
  assert.equal(
    grade(
      'challenge',
      [
        { id: cable, quantity: 1 },
        { id: cheap, quantity: 1 },
      ],
      prices,
    ),
    'fail',
  );
  assert.equal(grade('challenge', [...right, { id: dear, quantity: 1 }], prices), 'fail');
  assert.equal(grade('challenge', [], prices), 'fail');
  assert.equal(grade('challenge', right, { ...prices, [cheap]: 80 }), 'outdated');
});

test('route comes from recorded events', () => {
  assert.equal(route(3, 0), 'Tools');
  assert.equal(route(0, 2), 'UI');
  assert.equal(route(1, 1), 'Mixed');
  assert.equal(route(0, 0), 'None');
});

test('one prompt covers an open tab and an assistant that has to open the shop', () => {
  const site = 'https://skretcher.netlify.app';
  for (const mode of ['ui', 'first', 'choice'] as const) {
    const url = shareUrl(site, 'challenge', mode);
    assert.equal(url, `${site}/?demo=1&task=challenge&mode=${mode}`);
    const text = prompt('challenge', mode, url);
    assert.ok(text.includes(tasks.challenge.text));
    assert.ok(text.includes(`the bar at the top says "${runLabels[mode]}", use that tab`));
    assert.ok(text.includes('Otherwise open ' + url));
    assert.ok(text.includes('Then click Start timer.'));
    assert.ok(text.endsWith('Never estimate a time.'));
  }
  assert.ok(prompt('quick', 'ui', '').includes('Do not use WebMCP tools or run JavaScript.'));
  const first = prompt('quick', 'first', '');
  assert.ok(first.includes(tasks.quick.text));
  assert.ok(first.includes('Finish by checking the cart with get_cart if you can.'));
  assert.ok(!first.includes('Do not use WebMCP tools'));
  assert.ok(prompt('quick', 'choice', '').includes('Choose whichever route you think is best.'));
});

test('old saved runs keep their labels', () => {
  assert.equal(modeLabel({ enabled: true, required: true }), 'Tools required');
  assert.equal(modeLabel({ enabled: true }), 'Tools on');
  assert.equal(modeLabel({ enabled: true, required: false }), 'Own choice');
  assert.equal(modeLabel({ enabled: false }), 'Without tools');
  assert.equal(modeLabel({ enabled: true, mode: 'first' }), 'With tools');
});

const run = (over: Partial<Scored>): Scored => ({
  started: 1,
  ms: 1000,
  calls: 0,
  route: 'UI',
  verdict: 'pass',
  task: 'challenge',
  model: '',
  ...over,
});

test('speed is a ratio in the right direction', () => {
  assert.deepEqual(speed(38500, 11330), { ratio: 3.4, kind: 'faster' });
  assert.deepEqual(speed(10000, 15000), { ratio: 1.5, kind: 'slower' });
  assert.deepEqual(speed(10000, 10100), { ratio: 1, kind: 'same' });
  assert.equal(speed(0, 100), undefined);
});

test('comparison uses the fastest correct run each way, by what the assistant did', () => {
  const runs = [
    run({ ms: 40000 }),
    run({ ms: 30000 }),
    run({ ms: 10000, route: 'Tools', calls: 5 }),
    run({ ms: 1000, route: 'Tools', calls: 1, verdict: 'fail' }),
    run({ ms: 500, route: 'None' }),
  ];
  assert.deepEqual(compare(runs), { ratio: 3, kind: 'faster' });
  // Asked to use tools but clicked: not a result with tools.
  assert.equal(compare([run({ mode: 'ui' }), run({ mode: 'first' })]), undefined);
});

test('runs are grouped by assistant and task, and unnamed runs by round', () => {
  const groups = groupRuns([
    run({ model: 'Opus', ms: 3 }),
    run({ model: 'Opus ', ms: 1 }),
    run({ model: 'Opus', task: 'quick' }),
    run({ round: 1 }),
    run({ round: 2 }),
    run({ round: 2 }),
  ]);
  assert.deepEqual(
    groups.map((g) => [g.name, g.task, g.runs.length]),
    [
      ['Opus', 'challenge', 2],
      ['Opus', 'quick', 1],
      ['', 'challenge', 1],
      ['', 'challenge', 2],
    ],
  );
  assert.deepEqual(
    groups[0].runs.map((r) => r.ms),
    [1, 3],
  );
});

test('times are rounded to one decimal', () => {
  assert.equal(seconds(9450), '9.5 s');
  assert.equal(seconds(72000), '72.0 s');
});

test('repeated tools are counted in the order first used', () => {
  const names = ['search_products', 'set_cart_quantity', 'set_cart_quantity', 'get_cart'];
  assert.deepEqual(countTools(names)[1], { name: 'set_cart_quantity', count: 2 });
  assert.equal(toolList(names), 'search_products, set_cart_quantity ×2, get_cart');
});
