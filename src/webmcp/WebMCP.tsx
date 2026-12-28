'use client';
import { useEffect, useState } from 'react';
import { Timer, ChevronDown, Copy, X, ArrowUpRight } from 'lucide-react';
import { registerTools } from './register';
import { useCartStore } from '@/store/cartStore';
import {
  useDemo,
  start,
  stop,
  hydrate,
  timerTools,
  update,
  cartInfo,
  skipReasons,
  setMode,
  loadPrices,
  resumeWatch,
} from './timer';
import {
  appPrompt,
  modeLabel,
  modes,
  outdated,
  prompt,
  shareUrl,
  taskIds,
  tasks,
  type Mode,
} from './experiment';
import HowToTest, { Comparison, Explainer, Results } from './HowToTest';
import { money } from '@/lib/pricing';

function format(ms: number) {
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return pad(ms / 60000) + ':' + pad((ms / 1000) % 60) + '.' + Math.floor((ms % 1000) / 100);
}
function Clock({ started, last }: { started?: number; last: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!started) return;
    const tick = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(tick);
  }, [started]);
  return (
    <span role="timer" className="font-medium tabular-nums">
      {format(started ? Math.max(0, now - started) : last)}
    </span>
  );
}
const verdictLabel = { pass: 'Passed', fail: 'Failed', outdated: 'Task outdated' } as const;

function Panel() {
  const { active, model, mode, task, shop, timer, history, prices } = useDemo();
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState('');
  useCartStore((s) => s.items);
  const cart = cartInfo();

  const checking = timer === 'checking' || shop === 'checking';
  const stale = outdated(task, prices);
  function exportRuns() {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'skretcher-runs.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copy(instructions: string) {
    setFallback('');
    try {
      await navigator.clipboard.writeText(instructions);
      setNotice('Copied. Paste into your assistant.');
    } catch {
      setNotice('Clipboard unavailable. Select the prompt below.');
      setFallback(instructions);
    }
  }
  const reset = () => {
    setNotice('');
    setFallback('');
  };
  return (
    <div id="demo-panel" className="bg-surface text-foreground border-line border-b">
      <div className="shell grid gap-x-12 gap-y-4 py-5 md:grid-cols-2">
        <section>
          <h2 className="font-heading text-3xl font-medium md:text-4xl">Test your AI shopper</h2>
          <p className="text-muted mt-2 text-sm">
            Time an assistant on one task in three modes, one run at a time.
          </p>
          <Explainer />
          <fieldset className="mt-4" disabled={!!active}>
            <legend className="text-sm font-semibold">1. Choose a task</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {taskIds.map((id) => (
                <label key={id} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="task"
                    className="size-4 accent-current"
                    checked={task === id}
                    onChange={() => {
                      reset();
                      update({ task: id });
                    }}
                  />
                  {tasks[id].label}
                </label>
              ))}
            </div>
            <p className="text-sm" id="task-text">
              {tasks[task].text}
            </p>
            {stale && (
              <p className="text-danger mt-1 text-sm">
                Prices have changed since this task was written. Runs will be marked as task
                outdated, not failed.
              </p>
            )}
          </fieldset>
          <fieldset className="mt-4" disabled={!!active}>
            <legend className="text-sm font-semibold">2. Choose a mode</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {(Object.keys(modes) as Mode[]).map((id) => (
                <label key={id} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="mode"
                    className="size-4 accent-current"
                    checked={mode === id}
                    disabled={id !== 'ui' && (timer === 'unavailable' || checking)}
                    onChange={() => {
                      reset();
                      setMode(id);
                    }}
                  />
                  {modes[id]}
                </label>
              ))}
            </div>
            <p className="text-muted text-sm">{modeHelp[mode]}</p>
            {timer === 'unavailable' && (
              <p className="text-sm">
                Free choice and Tools first need WebMCP, which this browser doesn’t offer. On the
                live shop recent Chrome has it. Elsewhere, turn on
                chrome://flags/#enable-webmcp-testing.
              </p>
            )}
          </fieldset>
          <h3 className="mt-4 text-sm font-semibold">3. Copy the prompt</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              disabled={!!active || checking}
              className="button"
              onClick={() => copy(prompt(task, mode))}
            >
              <Copy size={16} aria-hidden />
              Copy prompt
            </button>
            <button
              type="button"
              disabled={!!active || checking}
              className="text-link min-h-11 text-sm"
              onClick={() => copy(appPrompt(task, mode, shareUrl(location.origin, task, mode)))}
            >
              Using another tab or app?
            </button>
          </div>
          <p className="text-muted mt-1 text-sm">
            Copy prompt is for an assistant in this browser. The link copies the same prompt with
            the shop address and steps to open it first.
          </p>
          <p role="status" className="mt-1 text-sm">
            {notice}
          </p>
          {fallback && (
            <p className="text-sm wrap-anywhere whitespace-pre-wrap select-all">{fallback}</p>
          )}
          {cart.count > 0 && !active && (
            <div className="border-danger mt-2 flex flex-wrap items-center gap-x-3 border-l-4 pl-3 text-sm">
              <span>
                The cart isn’t empty ({cart.count} · {money(cart.total)}). Empty it before the next
                run so the result can be checked.
              </span>
              <button
                type="button"
                className="text-link min-h-11"
                onClick={() => {
                  if (window.confirm('Remove all items from your demo cart?'))
                    useCartStore.getState().clearCart();
                }}
              >
                Empty cart
              </button>
            </div>
          )}
          <details className="mt-2 text-sm">
            <summary className="py-2 font-medium">Run settings</summary>
            <label>
              Model or tester (optional)
              <input
                className="field mt-1"
                maxLength={70}
                placeholder="Your assistant can fill this in"
                value={model}
                disabled={!!active}
                onChange={(e) => update({ model: e.target.value })}
              />
            </label>
          </details>
          <HowToTest />
          <Results />
        </section>
        <section className="min-w-0 text-sm">
          <p role="status" className="text-muted mt-2">
            {checking
              ? 'Checking browser…'
              : timer === 'unavailable'
                ? 'WebMCP unavailable in this browser. UI only.'
                : shop === 'failed' || timer === 'failed'
                  ? 'Tool registration failed. Use UI only.'
                  : shop === 'ready'
                    ? 'Shopping tools registered · Assistant access may vary.'
                    : 'Shopping tools off for UI only.'}
          </p>
          <Comparison history={history} task={task} />
        </section>
        {history.length > 0 && (
          <section className="border-line min-w-0 border-t pt-2 text-sm md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 className="eyebrow">Recent runs</h2>
              <div className="flex gap-4">
                <button type="button" className="text-link min-h-11" onClick={exportRuns}>
                  Export JSON
                </button>
                <button
                  type="button"
                  className="text-link min-h-11"
                  onClick={() => {
                    if (window.confirm('Clear all saved runs in this tab?'))
                      update({ history: [] });
                  }}
                >
                  Clear history
                </button>
              </div>
            </div>
            {history.map((r) => (
              <details key={r.started} className="border-line border-b py-2 wrap-anywhere">
                <summary className="py-1">
                  <b className="tabular-nums">{format(r.ms)}</b> · {modeLabel(r)}
                  {r.task && <> · {tasks[r.task].label}</>} · {r.model || 'Unlabeled'}
                  {r.pendingGrade && <span className="text-muted ml-2">Checking prices…</span>}
                  {r.verdict && (
                    <span
                      className={
                        'ml-2 font-semibold ' +
                        (r.verdict === 'pass'
                          ? 'text-success'
                          : r.verdict === 'fail'
                            ? 'text-danger'
                            : 'text-muted')
                      }
                    >
                      {verdictLabel[r.verdict]}
                    </span>
                  )}
                  <span className="block">
                    {r.route ? <>Route {r.route} · </> : null}
                    {r.calls} shopping calls
                    {r.uiChanges !== undefined && <> · {r.uiChanges} UI cart changes</>}
                    {r.total !== undefined && <> · {money(r.total)}</>}
                  </span>
                  {r.mode === 'first' && (r.route === 'UI' || r.route === 'Mixed') && (
                    <span className="block">UI fallback used</span>
                  )}
                  {r.skippedWebMCP && (
                    <span className="block">WebMCP skipped · {skipReasons[r.skippedWebMCP]}</span>
                  )}
                  {r.required && (
                    <span className="block">
                      {r.requirementMet ? 'Tool check passed' : 'Incomplete · Tool check failed'}
                    </span>
                  )}
                </summary>
                <p className="mt-1 whitespace-pre-wrap">{r.prompt}</p>
                {r.finalCart && (
                  <p>
                    Final cart:{' '}
                    {r.finalCart.length
                      ? r.finalCart.map((l) => l.quantity + ' × ' + l.title).join(', ')
                      : 'empty'}
                  </p>
                )}
                <p className="text-muted">
                  <time dateTime={new Date(r.started).toISOString()}>
                    {new Date(r.started).toLocaleString()}
                  </time>{' '}
                  · {r.ms} ms · Started by {r.source}, stopped by {r.stoppedBy}.
                  {!r.available ? ' Tools unavailable at finish.' : ''}
                </p>
              </details>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
const modeHelp: Record<Mode, string> = {
  ui: 'Shopping tools are not registered. The assistant clicks through the page.',
  choice: 'Shopping tools are registered. The assistant picks its own route.',
  first: 'The assistant tries the tools first. A fallback to the page is allowed and recorded.',
};
export default function WebMCP() {
  const { loaded, open, enabled, mode, active, expanded, history, shop, timer, announcement } =
    useDemo();
  useEffect(() => {
    hydrate();
    resumeWatch();
  }, []);
  useEffect(() => {
    if (open) void loadPrices();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    return registerTools(timerTools, (timer) => useDemo.setState({ timer }));
  }, [open]);
  if (!loaded) return <div className="h-11 bg-[#12323c]" aria-hidden />;
  return (
    <aside
      aria-label="Shopping experiment"
      className={active && !expanded ? 'sticky top-0 z-40' : ''}
    >
      <div className="bg-[#12323c] text-[#fffaf0]">
        <div className="shell flex flex-wrap items-center justify-between gap-x-3 text-sm">
          {!open ? (
            <button
              type="button"
              className="mx-auto flex min-h-11 items-center gap-2 font-medium"
              onClick={() => {
                update({ open: true, expanded: true });
                setMode('ui');
              }}
            >
              <Timer size={16} className="text-accent" aria-hidden />
              Try the WebMCP timer <ArrowUpRight size={15} aria-hidden />
            </button>
          ) : (
            <>
              <button
                type="button"
                aria-expanded={expanded}
                className="flex min-h-11 items-center gap-2 font-medium"
                onClick={() => update({ expanded: !expanded })}
              >
                <Timer className="text-accent" size={17} aria-hidden />
                WebMCP demo
                <ChevronDown size={15} aria-hidden />
              </button>
              <select
                aria-label="Run mode"
                className="min-h-10 max-w-full rounded-sm border border-white/40 bg-[#12323c] px-2 text-sm"
                value={mode}
                disabled={!!active || timer === 'unavailable' || shop === 'checking'}
                onChange={(e) => setMode(e.target.value as Mode)}
              >
                {(Object.keys(modes) as Mode[]).map((id) => (
                  <option key={id} value={id}>
                    {modes[id]}
                  </option>
                ))}
              </select>
              <div className="flex min-h-14 grow items-center justify-end gap-3 max-sm:justify-between">
                <Clock started={active?.started} last={history[0]?.ms ?? 0} />
                {active && <span className="text-xs">{active.calls} calls</span>}
                <button
                  type="button"
                  className="bg-accent min-h-11 rounded-sm px-3 font-semibold text-[#12323c]"
                  disabled={
                    !active &&
                    (timer === 'checking' || shop === 'checking' || (enabled && shop !== 'ready'))
                  }
                  onClick={() => (active ? stop('button') : start('button'))}
                >
                  {active ? 'Stop timer' : 'Start timer'}
                </button>
                {!active && (
                  <button
                    type="button"
                    aria-label="Close demo"
                    className="icon-button"
                    onClick={() => {
                      // Closing the demo restores the shop's normal tools and forgets the tester name.
                      update({ open: false, expanded: false, model: '' });
                      setMode(timer === 'unavailable' ? 'ui' : 'choice');
                    }}
                  >
                    <X size={18} aria-hidden />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {open && expanded && <Panel />}
    </aside>
  );
}
