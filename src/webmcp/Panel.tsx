import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { outdated, prompt, seconds, shareUrl, taskIds, tasks, type Mode } from './experiment';
import { Assistants, Benchmark } from './HowToTest';
import { AllRuns, cartText, didText, Pair, routeText, Verdict } from './Results';
import { cartInfo, nameAssistant, prepare, setMode, update, useDemo, type Run } from './timer';

const steps = [
  {
    mode: 'ui',
    title: 'Without tools',
    text: 'The assistant reads the page, then clicks, types and scrolls like a person.',
  },
  {
    mode: 'first',
    title: 'With tools',
    text: 'The shop hands the assistant tools for search and cart, so it can skip the clicking.',
  },
] as const;

function Mark({ run, number }: { run?: Run; number: number }) {
  const base = 'grid size-8 shrink-0 place-items-center rounded-full font-semibold ';
  if (run?.verdict === 'pass')
    return (
      <span className={base + 'bg-success text-background'}>
        <Check size={16} strokeWidth={2.5} aria-hidden />
      </span>
    );
  if (run?.verdict === 'fail')
    return (
      <span className={base + 'bg-danger text-background'}>
        <X size={16} strokeWidth={2.5} aria-hidden />
      </span>
    );
  return <span className={base + 'border-primary border'}>{number}</span>;
}

function PhoneHelp() {
  const [notice, setNotice] = useState('');
  const link = () => location.origin + '/?demo=1';
  return (
    <section className="hidden space-y-4 pb-4 max-sm:pointer-coarse:block">
      {steps.map(({ mode, title, text }) => (
        <div key={mode}>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-muted">{text}</p>
        </div>
      ))}
      <div className="border-line border-t pt-4">
        <h3 className="text-lg font-semibold">Test your own assistant</h3>
        <p className="text-muted">
          You need a computer and an assistant that can control the browser.
        </p>
        <button
          type="button"
          className="button mt-3 w-full"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link());
              setNotice('Link copied.');
            } catch {
              setNotice('Copy this link: ' + link());
            }
          }}
        >
          <Copy size={16} aria-hidden />
          Copy link for later
        </button>
        <p role="status" className="mt-2">
          {notice}
        </p>
      </div>
    </section>
  );
}

export default function Panel() {
  const { active, waiting, model, task, round, history, prices, shop, timer } = useDemo();
  const [view, setView] = useState<'test' | 'runs'>('test');
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState('');
  useCartStore((s) => s.items);
  const full = cartInfo().count > 0;

  const unsupported = timer === 'unavailable';
  const busy = !!active || timer === 'checking' || shop === 'checking';
  const latest = (mode: Mode) =>
    history.find((r) => r.round === round && r.task === task && r.mode === mode);
  const without = latest('ui');
  const tools = latest('first');
  const next = without?.verdict !== 'pass' ? 'ui' : tools?.verdict !== 'pass' ? 'first' : undefined;

  async function write(text: string) {
    setFallback('');
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      setNotice('Clipboard unavailable. Copy the text below.');
      setFallback(text);
      return false;
    }
  }
  async function copy(mode: Mode) {
    const copied = await write(prompt(task, mode, shareUrl(location.origin, task, mode)));
    if (unsupported && mode !== 'ui') {
      if (copied) setNotice('Copied. Paste it into an assistant that opens its own Chrome.');
      return;
    }
    useCartStore.getState().clearCart();
    if (!copied) {
      setMode(mode);
      update({ waiting: true, copied: true });
      return;
    }
    prepare(mode);
    // The panel closes, so keep keyboard users in the bar.
    document.getElementById('demo-toggle')?.focus();
  }
  // A phone can't run the test, so it gets the result and a link instead of the steps.
  const phone = !history.length && !active && !waiting;
  const desktop = phone ? 'max-sm:pointer-coarse:hidden' : '';
  // Emptying the cart is part of starting over, so the button says so.
  const label = (mode: Mode, text: string) =>
    full && !(unsupported && mode !== 'ui') ? 'Empty cart and copy ' + text : 'Copy ' + text;

  if (view === 'runs' && history.length)
    return (
      <div id="demo-panel" className="bg-surface text-foreground border-line border-b">
        <AllRuns history={history} task={task} onBack={() => setView('test')} />
      </div>
    );
  return (
    <div id="demo-panel" className="bg-surface text-foreground border-line border-b">
      <div className="shell grid gap-x-16 gap-y-8 pt-8 pb-3 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="font-heading text-3xl font-medium text-balance md:text-4xl">
            Do AI assistants shop faster with WebMCP?
          </h2>
          <p className={'mt-3 ' + desktop}>
            Give your assistant the same task twice. This page times each run and checks that the
            cart has the correct items.
          </p>
          <p className={'mt-3 ' + desktop} id="task-text">
            <strong>The task:</strong> {tasks[task].text}
          </p>
          {outdated(task, prices) && (
            <p className="text-danger mt-2 text-sm">
              Shop prices have changed since this task was written, so runs can’t be checked.
            </p>
          )}
          <ol className={'mt-5 ' + desktop}>
            {steps.map(({ mode, title, text }, i) => {
              const run = latest(mode);
              const name = 'prompt ' + (i + 1);
              return (
                <li
                  key={mode}
                  className="border-line flex flex-wrap items-center gap-x-5 gap-y-3 border-t py-4"
                >
                  <div className="flex min-w-0 flex-[1_1_17rem] gap-3.5">
                    <Mark run={run} number={i + 1} />
                    <div className="min-w-0">
                      <h3 className="text-lg leading-8 font-semibold">{title}</h3>
                      <p className="text-muted">
                        {run
                          ? [didText(run), routeText(run), run.verdict === 'fail' && cartText(run)]
                              .filter(Boolean)
                              .join('. ')
                          : text}
                      </p>
                    </div>
                  </div>
                  {run && (
                    <p className="text-right">
                      <b className="block text-xl tabular-nums">{seconds(run.ms)}</b>
                      <Verdict run={run} />
                    </p>
                  )}
                  {run && mode !== next ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="text-link min-h-11 text-sm"
                      onClick={() => copy(mode)}
                    >
                      Run again<span className="sr-only">: {label(mode, name)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className={mode === next ? 'button' : 'button button-outline'}
                      onClick={() => copy(mode)}
                    >
                      <Copy size={16} aria-hidden />
                      {label(mode, name)}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <div className={'border-line border-t pt-3 ' + desktop}>
            <p role="status">{notice}</p>
            {fallback && (
              <p className="my-2 text-sm wrap-anywhere whitespace-pre-wrap select-all">
                {fallback}
              </p>
            )}
            <p className="text-muted text-sm">
              Paste each prompt into a new chat, so the assistant doesn’t already know the page. It
              must be able to control a browser on a computer.
            </p>
            {unsupported && (
              <p className="mt-2 text-sm">
                This browser doesn’t offer WebMCP, so run 2 can’t start here. Use a recent Chrome on
                the live shop, or turn on chrome://flags/#enable-webmcp-testing.
              </p>
            )}
            {(shop === 'failed' || timer === 'failed') && (
              <p className="text-danger mt-2 text-sm">
                The shop’s tools didn’t load. Reload the page before run 2.
              </p>
            )}
            <Assistants />
          </div>
        </section>
        <section className="min-w-0 lg:pt-2">
          {without || tools ? <Pair without={without} tools={tools} /> : <Benchmark />}
          {without && tools && (
            <form
              className="mt-6"
              onSubmit={(e) => {
                e.preventDefault();
                nameAssistant(String(new FormData(e.currentTarget).get('assistant')));
                setView('runs');
              }}
            >
              <label htmlFor="assistant" className="font-semibold">
                Which assistant was this?
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2.5">
                <input
                  id="assistant"
                  name="assistant"
                  className="field min-w-0 flex-[1_1_14rem]"
                  maxLength={70}
                  placeholder="For example Opus 5.6 (high)"
                  defaultValue={model}
                />
                <button type="submit" className="button">
                  Save and see all runs
                </button>
              </div>
            </form>
          )}
          {history.length > 0 && !(without && tools) && (
            <button
              type="button"
              className="text-link mt-3 min-h-11"
              onClick={() => setView('runs')}
            >
              See all runs ({history.length})
            </button>
          )}
        </section>
        {phone && <PhoneHelp />}
        <details className={'border-line border-t text-sm lg:col-span-2 ' + desktop}>
          <summary className="py-3 font-medium">Options</summary>
          <div className="grid gap-x-16 gap-y-4 pb-4 lg:grid-cols-2">
            <fieldset disabled={!!active}>
              <legend className="font-semibold">Task</legend>
              {taskIds.map((id) => (
                <label key={id} className="flex min-h-11 items-center gap-2.5 py-1">
                  <input
                    type="radio"
                    name="task"
                    className="size-4 shrink-0 accent-current"
                    checked={task === id}
                    onChange={() => update({ task: id, waiting: false })}
                  />
                  <span>
                    <b>{tasks[id].label}</b>: {tasks[id].text}
                  </span>
                </label>
              ))}
            </fieldset>
            <div>
              <h3 className="font-semibold">Extra run</h3>
              <p className="mt-2">
                Let the assistant choose between the tools and the page. The result shows under all
                runs.
              </p>
              <button
                type="button"
                disabled={busy}
                className="text-link min-h-11"
                onClick={() => copy('choice')}
              >
                {label('choice', 'the extra prompt')}
              </button>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
