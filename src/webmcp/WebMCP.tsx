'use client';
import { useEffect, useState } from 'react';
import { Timer, ChevronDown, Copy, X, ArrowUpRight } from 'lucide-react';
import { registerTools } from './register';
import { useCartStore } from '@/store/cartStore';
import { useDemo, start, stop, hydrate, timerTools, update, cartInfo, skipReasons } from './timer';
import { appPrompt, tabPrompt } from './benchmark';
import HowToTest, { Results } from './HowToTest';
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
function Panel() {
  const { active, model, prompt, shop, timer, history } = useDemo();
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState('');
  useCartStore((s) => s.items);
  const cart = cartInfo();

  const updated = history[0] && history[0].initial !== cart.signature;
  const checking = timer === 'checking' || shop === 'checking';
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
  return (
    <div id="demo-panel" className="bg-surface text-foreground border-line border-b">
      <div className="shell grid gap-x-12 gap-y-4 py-5 md:grid-cols-2">
        <section>
          <h2 className="font-heading text-3xl font-medium md:text-4xl">Test your AI shopper</h2>
          <p className="text-muted mt-2 text-sm">
            Time an assistant on one task, first without WebMCP and then with it.
          </p>
          <label className="mt-3 block text-sm font-medium">
            Shopping task
            <textarea
              className="field mt-1"
              rows={4}
              maxLength={1500}
              value={prompt}
              disabled={!!active}
              onChange={(e) => {
                setNotice('');
                setFallback('');
                update({ prompt: e.target.value });
              }}
            />
          </label>
          <h3 className="mt-4 text-sm font-semibold">Where is your assistant?</h3>
          <ul className="divide-line divide-y">
            {[
              {
                title: 'In this browser',
                desc: 'It can already see and control this tab.',
                label: 'Copy short prompt',
                text: () => tabPrompt(prompt),
              },
              {
                title: 'In another tab or app',
                desc: 'A chat on your phone or computer that opens the shop in its own browser.',
                label: 'Copy full prompt',
                text: () => appPrompt(prompt, location.origin + '/?demo=1'),
              },
            ].map(({ title, desc, label, text }) => (
              <li key={title} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 basis-52 text-sm">
                  <strong>{title}</strong>
                  <p className="text-muted">{desc}</p>
                </div>
                <button
                  type="button"
                  disabled={!!active || checking || !prompt.trim()}
                  className="button"
                  onClick={() => copy(text())}
                >
                  <Copy size={16} aria-hidden />
                  {label}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            {cart.count > 0 && (
              <span className="text-muted text-sm">
                {cart.count} in cart · {money(cart.total)}
              </span>
            )}
            {cart.count > 0 && (
              <button
                className="text-link min-h-11 text-sm"
                disabled={!!active}
                onClick={() => {
                  if (window.confirm('Remove all items from your demo cart?'))
                    useCartStore.getState().clearCart();
                }}
              >
                Empty cart
              </button>
            )}
          </div>
          <p role="status" className="text-sm">
            {notice}
          </p>
          {fallback && (
            <p className="text-sm wrap-anywhere whitespace-pre-wrap select-all">{fallback}</p>
          )}
          {updated && cart.count > 0 && (
            <p className="mt-2 text-sm">Empty the cart before the next run.</p>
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
        </section>
        <section className="min-w-0 text-sm">
          <h2 className="eyebrow mt-2">One task, two runs</h2>
          <ol className="my-4 space-y-3">
            {[
              ['WebMCP off', 'Start the clock, shop by clicking, stop the clock.'],
              ['WebMCP on', 'Same task and clock, using the shop’s tools.'],
            ].map(([title, desc], i) => (
              <li key={title} className="flex items-center gap-3">
                <span className="bg-primary text-background grid size-7 shrink-0 place-items-center rounded-full tabular-nums">
                  {i + 1}
                </span>
                <div>
                  <strong>{title}</strong>
                  <p className="text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
          <p role="status" className="text-muted">
            {checking
              ? 'Checking browser…'
              : timer === 'unavailable'
                ? 'WebMCP unavailable in this browser. UI only.'
                : shop === 'failed' || timer === 'failed'
                  ? 'Tool registration failed. Use UI only.'
                  : shop === 'ready'
                    ? 'WebMCP enabled · Assistant access may vary.'
                    : 'Shopping tools off for UI only.'}
          </p>
          <Results />
        </section>
        {history.length > 0 && (
          <section className="border-line min-w-0 border-t pt-2 text-sm md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 className="eyebrow">Recent runs</h2>
              <div className="flex gap-4">
                <button type="button" className="text-link min-h-11" onClick={exportRuns}>
                  Export JSON
                </button>
                <button className="text-link min-h-11" onClick={() => update({ history: [] })}>
                  Clear history
                </button>
              </div>
            </div>
            {history[0] && !history[0].required && !history[0].skippedWebMCP && !active && (
              <div className="my-3 flex flex-wrap items-center gap-2">
                <span>Can’t run Tools required?</span>
                {(['failed', 'inaccessible'] as const).map((reason) => (
                  <button
                    key={reason}
                    className="text-link min-h-11"
                    onClick={() =>
                      update({
                        history: [{ ...history[0], skippedWebMCP: reason }, ...history.slice(1)],
                      })
                    }
                  >
                    {skipReasons[reason]}
                  </button>
                ))}
              </div>
            )}
            {history.map((r) => (
              <details key={r.started} className="border-line border-b py-2 wrap-anywhere">
                <summary className="py-1">
                  <b className="tabular-nums">{format(r.ms)}</b> ·{' '}
                  {r.required
                    ? 'Tools required'
                    : r.enabled
                      ? r.required === undefined
                        ? 'Tools on'
                        : 'Free choice'
                      : 'UI only'}{' '}
                  · {r.calls} shopping calls · {r.model || 'Unlabeled'}
                  {r.skippedWebMCP && (
                    <span className="block">WebMCP skipped · {skipReasons[r.skippedWebMCP]}</span>
                  )}
                  {r.required && (
                    <span className="block">
                      {r.requirementMet ? 'Tool check passed' : 'Incomplete · Tool check failed'}
                    </span>
                  )}
                  {r.enabled && !r.calls && <span className="block">No shopping tool used</span>}
                </summary>
                <p className="mt-1 whitespace-pre-wrap">{r.prompt}</p>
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
export default function WebMCP() {
  const { loaded, open, enabled, required, active, expanded, history, shop, timer } = useDemo();
  useEffect(hydrate, []);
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
              onClick={() =>
                update({ open: true, expanded: true, enabled: false, required: false })
              }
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
                value={!enabled ? 'ui' : required ? 'required' : 'choice'}
                disabled={!!active || timer === 'unavailable' || shop === 'checking'}
                onChange={(e) =>
                  update({
                    enabled: e.target.value !== 'ui',
                    required: e.target.value === 'required',
                  })
                }
              >
                <option value="ui">UI only</option>
                <option value="choice">Free choice</option>
                <option value="required">Tools required</option>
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
                    onClick={() =>
                      update({
                        open: false,
                        expanded: false,
                        enabled: timer !== 'unavailable',
                        required: false,
                      })
                    }
                  >
                    <X size={18} aria-hidden />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {open && expanded && <Panel />}
    </aside>
  );
}
