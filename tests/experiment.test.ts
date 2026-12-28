import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appPrompt,
  compare,
  grade,
  liveTotal,
  modeLabel,
  outdated,
  prompt,
  route,
  shareUrl,
  tasks,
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

test('prompts match the selected task and mode', () => {
  const ui = prompt('quick', 'ui');
  assert.ok(ui.startsWith('Do this shopping task on the Skretcher page: ' + tasks.quick.text));
  assert.ok(ui.includes('Check that Run mode is set to UI only, then click Start timer.'));
  assert.ok(ui.includes('Do not use WebMCP tools or run JavaScript.'));
  assert.ok(ui.endsWith('Never estimate a time.'));
  const choice = prompt('challenge', 'choice');
  assert.ok(choice.includes(tasks.challenge.text));
  assert.ok(choice.includes('set to Free choice'));
  assert.ok(choice.includes('Choose whichever route you think is best.'));
  const first = prompt('challenge', 'first');
  assert.ok(first.includes('set to Tools first'));
  assert.ok(first.includes('Finish by checking the cart with get_cart if you can.'));
  assert.ok(!first.includes('Do not use WebMCP tools'));
  const url = shareUrl('https://skretcher.netlify.app', 'challenge', 'first');
  assert.equal(url, 'https://skretcher.netlify.app/?demo=1&task=challenge&mode=first');
  const app = appPrompt('challenge', 'first', url);
  assert.ok(app.startsWith('First open ' + url));
  assert.ok(app.includes('Task is set to Challenge'));
  assert.ok(app.endsWith(first));
});

test('old saved runs keep their labels', () => {
  assert.equal(modeLabel({ enabled: true, required: true }), 'Tools required');
  assert.equal(modeLabel({ enabled: true }), 'Tools on');
  assert.equal(modeLabel({ enabled: true, required: false }), 'Free choice');
  assert.equal(modeLabel({ enabled: false }), 'UI only');
  assert.equal(modeLabel({ enabled: true, mode: 'first' }), 'Tools first');
});

test('comparison ignores failed runs and other tasks', () => {
  const rows = compare(
    [
      { task: 'quick', mode: 'ui', verdict: 'pass', ms: 20000 },
      { task: 'quick', mode: 'ui', verdict: 'pass', ms: 16000 },
      { task: 'quick', mode: 'choice', verdict: 'pass', ms: 12000 },
      { task: 'quick', mode: 'choice', verdict: 'fail', ms: 1000 },
      { task: 'quick', mode: 'first', verdict: 'pass', ms: 20000 },
      { task: 'challenge', mode: 'first', verdict: 'pass', ms: 100 },
      { verdict: undefined, ms: 50 },
    ],
    'quick',
  );
  assert.deepEqual(
    rows.map((r) => [r.mode, r.passed, r.runs, r.best, r.change]),
    [
      ['ui', 2, 2, 16000, undefined],
      ['choice', 1, 2, 12000, -25],
      ['first', 1, 1, 20000, 25],
    ],
  );
  assert.equal(
    compare([{ task: 'quick', mode: 'choice', verdict: 'pass', ms: 1 }], 'quick')[1].change,
    undefined,
  );
});
