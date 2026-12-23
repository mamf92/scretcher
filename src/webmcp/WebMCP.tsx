'use client';
import { useEffect, useState } from 'react';
import { Timer, ChevronDown, Copy, X, ArrowUpRight } from 'lucide-react';
import { registerTools } from './register';
import { useCartStore } from '@/store/cartStore';
import { useDemo, start, stop, hydrate, timerTools, update, cartInfo, skipReasons } from './timer';
import { benchmarkPrompt } from './benchmark';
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
  useCartStore((s) => s.items);
  const cart = cartInfo();
  const available = shop === 'ready';
  const updated = history[0] && history[0].initial !== cart.signature;
  const instructions = benchmarkPrompt(prompt, location.origin + '/?demo=1');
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
  async function copy() {
    try {
      await navigator.clipboard.writeText(instructions);
      setNotice('Copied instructions for your assistant.');
    } catch {
      setNotice('Clipboard unavailable. Select the instructions below.');
    }
  }
  return (
    <div id="demo-panel" className="bg-surface text-foreground border-line border-b">
      <div className="shell grid gap-6 py-6 md:grid-cols-2 md:gap-12">
        <section>
          <h2 className="section-title">Time a shopping task</h2>
          <p className="text-muted my-3 text-sm">
            Copy one prompt to run the same task twice, first with the UI and then with WebMCP where
            supported.
          </p>
          <HowToTest />
          <label className="block text-sm font-medium">
            Model or tester
            <input
              className="field mt-1"
              maxLength={70}
              placeholder="e.g. Local assistant"
              value={model}
              disabled={!!active}
              onChange={(e) => update({ model: e.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm font-medium">
            Shopping task
            <textarea
              className="field mt-1"
              rows={3}
              maxLength={1500}
              value={prompt}
              disabled={!!active}
              onChange={(e) => {
                setNotice('');
                update({ prompt: e.target.value });
              }}
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!!active || checking || !prompt.trim()}
              className="button"
              onClick={copy}
            >
              <Copy size={16} aria-hidden />
              Copy benchmark prompt
            </button>
            <span className="text-muted text-sm">
              {cart.count} in cart · {money(cart.total)}
            </span>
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
          {notice.startsWith('Clipboard') && (
            <p className="wrap-anywhere whitespace-pre-wrap select-all">{instructions}</p>
          )}
          {updated && (
            <p className="mt-2 text-sm">
              Your cart differs from the last starting cart. Restore it for a fair comparison.
            </p>
          )}
        </section>
        <section className="min-w-0 text-sm">
          <h2 className="eyebrow mb-3">Browser tools</h2>
          <p role="status" className="font-semibold">
            {timer === 'unavailable'
              ? 'WebMCP unavailable in this browser'
              : timer === 'failed' || shop === 'failed'
                ? 'Tool registration failed'
                : timer === 'ready'
                  ? available
                    ? '5 shopping tools + 2 timer tools registered'
                    : shop === 'off'
                      ? '2 timer tools registered · UI only'
                      : 'Checking shopping tools…'
                  : 'Checking browser support…'}
          </p>
          <p className="text-muted my-2">
            {timer === 'ready'
              ? 'Check assistant access before Run 2. If tools are missing, record the reason under Recent runs.'
              : 'Use the timer buttons for Run 1. Skip Run 2 if WebMCP is unavailable.'}{' '}
            <a
              className="text-link"
              target="_blank"
              rel="noreferrer"
              href="https://developer.chrome.com/docs/ai/webmcp"
            >
              Chrome setup <ArrowUpRight size={14} className="inline" aria-hidden />
            </a>
          </p>
          {timer === 'ready' && (
            <p className="text-muted font-mono text-xs leading-5">
              start_timer · stop_timer
              {available
                ? ' · search_products · get_product · get_cart · set_cart_quantity · remove_from_cart'
                : ''}
            </p>
          )}
          <div className="border-line mt-5 flex flex-wrap items-center justify-between gap-x-3 border-t pt-3">
            <h2 className="eyebrow">Recent runs</h2>
            {history.length > 0 && (
              <div className="flex gap-4">
                <button type="button" className="text-link min-h-11" onClick={exportRuns}>
                  Export JSON
                </button>
                <button className="text-link min-h-11" onClick={() => update({ history: [] })}>
                  Clear history
                </button>
              </div>
            )}
          </div>
          {!history.length && (
            <p className="text-muted mt-2">
              Your last 10 times and prompts stay in this tab. Check the cart yourself to verify the
              result.
            </p>
          )}
          {history[0] && !history[0].enabled && !history[0].skippedWebMCP && !active && (
            <div className="my-3 flex flex-wrap items-center gap-2">
              <span>Skip Run 2?</span>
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
            <details key={r.started} className="border-line border-b py-2">
              <summary className="py-1">
                <b className="tabular-nums">{format(r.ms)}</b> ·{' '}
                {r.enabled ? 'Tools on' : 'UI only'} · {r.calls} shopping calls ·{' '}
                {r.model || 'Unlabeled'}
                {r.skippedWebMCP && (
                  <span className="block">WebMCP skipped · {skipReasons[r.skippedWebMCP]}</span>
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
          <Results />
        </section>
      </div>
    </div>
  );
}
export default function WebMCP() {
  const { loaded, open, enabled, active, expanded, history, shop, timer } = useDemo();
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
              onClick={() => update({ open: true, expanded: true, enabled: shop === 'ready' })}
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
              <button
                type="button"
                role="switch"
                aria-label="Shopping tools"
                aria-checked={enabled}
                disabled={!!active || timer === 'unavailable' || shop === 'checking'}
                onClick={() => update({ enabled: !enabled })}
                className="flex min-h-11 items-center gap-2"
              >
                <span
                  className={
                    'flex h-5 w-9 items-center rounded-full p-[3px] ' +
                    (enabled ? 'bg-accent justify-end' : 'bg-white/60')
                  }
                >
                  <span className="size-3.5 rounded-full bg-[#12323c]" />
                </span>
                {enabled ? 'Tools on' : 'UI only'}
              </button>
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
                      update({ open: false, expanded: false, enabled: timer !== 'unavailable' })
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
