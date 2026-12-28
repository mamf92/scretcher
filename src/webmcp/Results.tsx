import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  compare,
  groupRuns,
  modeLabel,
  seconds,
  toolList,
  usedTools,
  type Speed,
  type TaskId,
} from './experiment';
import { clearRuns, nextAssistant, verdictLabel, type Run } from './timer';

const barColor = (tools: boolean) => (tools ? 'bg-primary' : 'bg-[#7f8a8d]');
const plural = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');

function speedText({ ratio, kind }: Speed) {
  return kind === 'same' ? 'About as fast with tools' : `${ratio}× ${kind} with tools`;
}
// Green is faster and red is slower. The arrow and words say the same without colour.
function SpeedLabel({ speed, size }: { speed: Speed; size: number }) {
  const Icon = speed.kind === 'faster' ? ArrowDown : speed.kind === 'slower' ? ArrowUp : null;
  const color = { faster: 'text-success', slower: 'text-danger', same: '' }[speed.kind];
  return (
    <span className={'inline-flex items-center gap-1.5 font-semibold ' + color}>
      {Icon && <Icon size={size} strokeWidth={2.5} aria-hidden />}
      {speedText(speed)}
    </span>
  );
}
export function Headline({ speed }: { speed: Speed }) {
  return (
    <p className="mt-2 text-3xl tracking-tight">
      <SpeedLabel speed={speed} size={28} />
    </p>
  );
}

type Bar = { label: string; ms?: number; tools: boolean };
export function Bars({ rows }: { rows: Bar[] }) {
  const max = Math.max(...rows.map((r) => r.ms ?? 0));
  return (
    <dl className="mt-5 grid gap-4">
      {rows.map(({ label, ms, tools }) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1.5">
          <dt className="font-medium">{label}</dt>
          <dd className={ms === undefined ? 'text-muted' : 'font-semibold tabular-nums'}>
            {ms === undefined ? 'Not run yet' : seconds(ms)}
          </dd>
          <div aria-hidden className="h-7 w-full">
            {ms === undefined ? (
              <div className="border-muted h-full rounded-r-sm border border-dashed" />
            ) : (
              <div
                className={'h-full rounded-r-sm ' + barColor(tools)}
                style={{ width: (ms / max) * 100 + '%' }}
              />
            )}
          </div>
        </div>
      ))}
    </dl>
  );
}

export function cartText(run: Run) {
  if (!run.finalCart) return '';
  return run.finalCart.length
    ? 'The cart had ' + run.finalCart.map((l) => l.quantity + ' × ' + l.title).join(', ') + '.'
    : 'The cart was empty.';
}
// What the page recorded, in words.
export function routeText(run: Run) {
  const clicks = run.uiChanges ?? 0;
  if (!usedTools(run)) return clicks ? plural(clicks, 'cart change') : '';
  const names = run.tools?.length ? ': ' + toolList(run.tools) : '';
  const mixed = clicks ? ', plus ' + plural(clicks, 'cart change') + ' by clicking' : '';
  return plural(run.calls, 'tool call') + names + mixed;
}
export function didText(run: Run) {
  return usedTools(run) ? 'Used tools' : run.route === 'None' ? 'Changed nothing' : 'Clicked';
}
export function Verdict({ run }: { run: Run }) {
  if (run.pendingGrade) return <span className="text-muted">Checking cart…</span>;
  if (!run.verdict) return <span className="text-muted">Not checked</span>;
  const color = { pass: 'text-success', fail: 'text-danger', outdated: 'text-muted' }[run.verdict];
  return <span className={'font-medium ' + color}>{verdictLabel[run.verdict]}</span>;
}

// The two runs of the current assistant, side by side.
export function Pair({ without, tools }: { without?: Run; tools?: Run }) {
  const both = without && tools;
  const runs = [without, tools].filter((r) => r !== undefined);
  const speed = both && compare([without, tools]);
  let title = '';
  let text = '';
  if (!both) {
    const done = (without ?? tools)!;
    title = `${seconds(done.ms)} ${without ? 'without' : 'with'} tools. One run to go.`;
  } else if (runs.some((r) => r.pendingGrade)) title = 'Checking the cart…';
  else if (speed) text = `${seconds(tools.ms)} with tools and ${seconds(without.ms)} without.`;
  else if (runs.some((r) => r.verdict === 'outdated')) {
    title = 'Shop prices have changed';
    text = 'The task no longer matches the shop, so these runs can’t be checked.';
  } else if (runs.some((r) => r.verdict !== 'pass')) {
    title = 'No fair comparison yet';
    text = 'Both runs need the correct items in the cart. Try the wrong one again.';
  } else {
    title = 'The tools weren’t used';
    text =
      'Your assistant clicked through the page in both runs, so this says nothing about speed with tools. It may not be able to call WebMCP tools.';
  }
  return (
    <>
      <h3 className="text-sm font-semibold">Your result</h3>
      {speed ? (
        <Headline speed={speed} />
      ) : (
        <p className="mt-2 text-2xl font-semibold tracking-tight">{title}</p>
      )}
      {text && <p className="mt-1">{text}</p>}
      <Bars
        rows={[
          { label: 'Without tools', ms: without?.ms, tools: false },
          { label: 'With tools', ms: tools?.ms, tools: !tools || usedTools(tools) },
        ]}
      />
    </>
  );
}

function range(runs: Run[]) {
  const times = runs.map((r) => r.ms);
  const [low, high] = [seconds(Math.min(...times)), seconds(Math.max(...times))];
  return low === high ? low : low.replace(' s', '') + ' to ' + high;
}
function asked(run: Run) {
  if (run.mode === 'choice') return 'Free to choose';
  if (run.mode === 'first' && !usedTools(run)) return 'Asked to use tools';
  return run.mode ? '' : modeLabel(run);
}
function exportRuns(history: Run[]) {
  const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'skretcher-runs.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AllRuns({
  history,
  task,
  onBack,
}: {
  history: Run[];
  task: TaskId;
  onBack: () => void;
}) {
  const max = Math.max(...history.map((r) => r.ms), 1);
  const correct = history.filter((r) => r.verdict === 'pass' && r.task === task);
  const tools = correct.filter(usedTools);
  const clicks = correct.filter((r) => !usedTools(r) && r.route !== 'None');
  return (
    <div className="shell grid gap-x-16 gap-y-8 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section>
        <h2 className="font-heading text-3xl font-medium md:text-4xl">All your runs</h2>
        {correct.length > 0 && (
          <p className="mt-3">
            {tools.length > 0 && (
              <span className="block">
                <strong>{plural(tools.length, 'run')} used the tools:</strong> {range(tools)}
              </span>
            )}
            {clicks.length > 0 && (
              <span className="block">
                <strong>{plural(clicks.length, 'run')} clicked:</strong> {range(clicks)}
              </span>
            )}
          </p>
        )}
        <p className="text-muted mt-3 text-sm">
          Colour shows what the assistant did, not what it was asked to do. Faster or slower is only
          worked out within one assistant, from its fastest run each way with the correct items.
        </p>
        <button
          type="button"
          className="button mt-5"
          onClick={() => {
            nextAssistant();
            onBack();
          }}
        >
          Test another assistant
        </button>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm">
          <button type="button" className="text-link min-h-11" onClick={onBack}>
            Back to the test
          </button>
          <button type="button" className="text-link min-h-11" onClick={() => exportRuns(history)}>
            Export runs
          </button>
          <button
            type="button"
            className="text-link min-h-11"
            onClick={() => {
              if (!window.confirm('Clear all runs saved in this browser?')) return;
              clearRuns();
              onBack();
            }}
          >
            Clear runs
          </button>
        </div>
      </section>
      <section className="grid min-w-0 gap-8">
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className={'size-3.5 rounded-xs ' + barColor(true)} />
            Used the shop’s tools
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className={'size-3.5 rounded-xs ' + barColor(false)} />
            Clicked through the page
          </span>
        </p>
        {groupRuns(history).map((group) => {
          const speed = group.task && compare(group.runs);
          const passed = group.runs.filter((r) => r.verdict === 'pass');
          const name = group.name || 'Assistant not named';
          const title = group.task === 'quick' ? name + ', shorter task' : name;
          return (
            <section key={title + group.runs[0].started}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold">{title}</h3>
                {speed ? (
                  <SpeedLabel speed={speed} size={16} />
                ) : (
                  passed.length > 0 && (
                    <span className="text-muted text-sm">
                      {passed.some(usedTools)
                        ? 'Needs a run without tools to compare'
                        : group.runs.some(usedTools)
                          ? 'Needs a correct run with tools to compare'
                          : passed.some((r) => r.mode && r.mode !== 'ui')
                            ? 'Never used the tools'
                            : 'Needs a run with tools to compare'}
                    </span>
                  )
                )}
              </div>
              <ul aria-label={'Runs by ' + title} className="text-sm">
                {group.runs.map((r) => (
                  <li
                    key={r.started}
                    className="border-line grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-t py-2.5 sm:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_7rem]"
                  >
                    <div className="max-sm:col-span-2">
                      <span className="font-medium">{didText(r)}</span>
                      <span className="text-muted block">
                        {[asked(r), routeText(r)].filter(Boolean).join('. ')}
                      </span>
                      {r.verdict === 'fail' && (
                        <span className="text-muted block">{cartText(r)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden
                        className={'h-4.5 rounded-r-sm ' + barColor(usedTools(r))}
                        style={{ width: (r.ms / max) * 70 + '%' }}
                      />
                      <span className="font-semibold whitespace-nowrap tabular-nums">
                        {seconds(r.ms)}
                      </span>
                    </div>
                    <div className="text-right">
                      <Verdict run={r} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </section>
    </div>
  );
}
