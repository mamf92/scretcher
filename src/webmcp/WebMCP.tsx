'use client';
import { useEffect, useState } from 'react';
import { Timer, ChevronDown, X, ArrowUpRight } from 'lucide-react';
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
  setMode,
  loadPrices,
  resumeWatch,
  syncTabs,
} from './timer';
import { countTools, runLabels, seconds } from './experiment';
import Panel from './Panel';

function Clock({ started }: { started: number }) {
  const [now, setNow] = useState(started);
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(tick);
  }, []);
  return (
    <span role="timer" className="text-lg font-semibold tabular-nums">
      {seconds(Math.max(0, now - started))}
    </span>
  );
}

// What the page has seen the assistant do so far in this run.
function Live() {
  const active = useDemo((s) => s.active);
  if (!active) return null;
  const clicks = active.uiChanges ?? 0;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1">
      {active.enabled && (
        <>
          <span>
            {active.calls} tool {active.calls === 1 ? 'call' : 'calls'}
          </span>
          <ul aria-label="Tools used" className="contents">
            {countTools(active.tools ?? []).map(({ name, count }) => (
              <li key={name} className="rounded-xs bg-white/15 px-2 py-0.5 font-mono text-xs">
                {name}
                {count > 1 && ' ×' + count}
              </li>
            ))}
          </ul>
        </>
      )}
      {(!active.enabled || clicks > 0) && (
        <span>
          {clicks} cart {clicks === 1 ? 'change' : 'changes'} by clicking
        </span>
      )}
    </div>
  );
}

function Waiting() {
  const { copied, enabled, shop } = useDemo();
  useCartStore((s) => s.items);
  if (enabled && shop === 'failed')
    return <span>The shop’s tools didn’t load. Reload the page.</span>;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 py-1 text-white/85">
      <span>
        {copied ? 'Prompt copied. Paste it into a new chat. ' : 'Ready. '}
        Your assistant starts the timer.
      </span>
      {cartInfo().count > 0 && (
        <button
          type="button"
          className="text-link min-h-11 text-white"
          onClick={() => useCartStore.getState().clearCart()}
        >
          Empty cart first
        </button>
      )}
    </div>
  );
}

export default function WebMCP() {
  const { loaded, open, enabled, mode, active, waiting, expanded, shop, timer, announcement } =
    useDemo();
  const ready = waiting && !active;
  useEffect(() => {
    hydrate();
    resumeWatch();
    window.addEventListener('storage', syncTabs);
    return () => window.removeEventListener('storage', syncTabs);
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
      className={(active || ready) && !expanded ? 'sticky top-0 z-40' : ''}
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
              Try the WebMCP demo <ArrowUpRight size={15} aria-hidden />
            </button>
          ) : (
            <>
              <button
                type="button"
                id="demo-toggle"
                aria-expanded={expanded}
                className="flex min-h-14 items-center gap-2 text-left font-semibold"
                onClick={() => update({ expanded: !expanded })}
              >
                <Timer className="text-accent shrink-0" size={17} aria-hidden />
                {active || ready ? runLabels[active?.mode ?? mode] : 'WebMCP demo'}
                <ChevronDown
                  size={15}
                  className={expanded ? 'shrink-0 rotate-180' : 'shrink-0'}
                  aria-hidden
                />
              </button>
              {active ? <Live /> : ready ? <Waiting /> : null}
              <div className="ml-auto flex min-h-14 items-center justify-end gap-3">
                {active && <Clock key={active.started} started={active.started} />}
                {(active || ready) && (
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
                )}
                {!active && (
                  <button
                    type="button"
                    aria-label="Close demo"
                    className="icon-button"
                    onClick={() => {
                      // Closing the demo restores the shop's normal tools.
                      update({ open: false, expanded: false, waiting: false });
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
