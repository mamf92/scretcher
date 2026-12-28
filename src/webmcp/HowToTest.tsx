import { ArrowDown, ArrowUp } from 'lucide-react';
import { compare, modes, tasks, type TaskId } from './experiment';
import type { Run } from './timer';

export function Explainer() {
  return (
    <div className="mt-2 space-y-2 text-sm">
      <p>
        <strong>Without WebMCP</strong>, an AI assistant shops the way a person does. It reads the
        page or a screenshot, then clicks, types and scrolls one step at a time.
      </p>
      <p>
        <strong>With WebMCP</strong>, the shop hands the assistant tools such as search_products and
        set_cart_quantity. The assistant calls them directly and gets structured answers back,
        without hunting for buttons.
      </p>
    </div>
  );
}

export default function HowToTest() {
  return (
    <details name="help" className="border-line mt-4 border-t text-sm">
      <summary className="py-3 font-semibold">Setup help</summary>
      <p>
        <strong>UI only</strong> works with any assistant that can click on a live page, such as{' '}
        <a
          className="text-link"
          href="https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome"
          target="_blank"
          rel="noreferrer"
        >
          Claude in Chrome
        </a>
        .
      </p>
      <p className="mt-2">
        <strong>Free choice</strong> and <strong>Tools first</strong> need a recent Chrome and an
        assistant that can call WebMCP tools. Try Claude Code with{' '}
        <a
          className="text-link"
          href="https://github.com/mamf92/scretcher#test-with-claude-code"
          target="_blank"
          rel="noreferrer"
        >
          Chrome DevTools MCP
        </a>
        .
      </p>
      <p className="mt-2">
        Start a new chat for each run, so the assistant does not already know the page. Empty the
        cart between runs.
      </p>
      <p className="mt-2">
        The page records tool calls and cart changes itself and checks the final cart against the
        task. Results stay in this tab, so export them before closing it.
      </p>
    </details>
  );
}

function seconds(ms?: number) {
  return ms === undefined ? '–' : (ms / 1000).toFixed(2) + ' s';
}

export function Comparison({ history, task }: { history: Run[]; task: TaskId }) {
  const rows = compare(history, task);
  const baseline = rows[0].best !== undefined;
  return (
    <section aria-labelledby="compare-title" className="mt-2">
      <h2 id="compare-title" className="eyebrow">
        Compare modes · {tasks[task].label}
      </h2>
      <table className="my-3 w-full text-left tabular-nums">
        <caption className="sr-only">
          Fastest passed run for each mode, compared with UI only. Failed runs are not counted.
        </caption>
        <thead>
          <tr className="border-line border-b">
            <th className="py-1">Mode</th>
            <th className="py-1">Passed</th>
            <th className="py-1 text-right">Fastest</th>
            <th className="py-1 text-right">vs UI only</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const faster = row.change !== undefined && row.change < 0;
            const slower = row.change !== undefined && row.change > 0;
            return (
              <tr key={row.mode} className="border-line border-b">
                <th className="py-2 font-normal">{modes[row.mode]}</th>
                <td>
                  {row.passed}/{row.runs}
                </td>
                <td className="text-right">{seconds(row.best)}</td>
                <td
                  className={
                    'text-right font-semibold ' +
                    (faster ? 'text-success' : slower ? 'text-danger' : 'text-muted')
                  }
                >
                  {row.mode === 'ui' ? (
                    <span className="font-normal">Baseline</span>
                  ) : row.change === undefined ? (
                    '–'
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      {faster ? (
                        <ArrowDown size={14} aria-hidden />
                      ) : slower ? (
                        <ArrowUp size={14} aria-hidden />
                      ) : null}
                      {row.change === 0
                        ? 'Same'
                        : Math.abs(row.change) + '% ' + (faster ? 'faster' : 'slower')}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="text-muted">
        {baseline
          ? 'Green is faster than UI only, red is slower. Failed runs stay in Recent runs but never count.'
          : 'Pass a UI only run to get a baseline. Failed runs stay in Recent runs but never count.'}
      </p>
    </section>
  );
}

export function Results() {
  return (
    <details name="help" className="border-line mt-4 border-t text-sm">
      <summary className="py-3 font-semibold">Earlier benchmark · 10 verified runs</summary>
      <p>
        In our original two-mode test, GPT-6.2 Sol at low effort added one Gaming Mouse and one USB
        charger cable for under $110. All ten carts and reported totals matched $105.98. No orders
        were placed.
      </p>
      <table className="my-3 w-full text-left tabular-nums">
        <caption className="sr-only">Task success and median elapsed time by mode</caption>
        <thead>
          <tr>
            <th>Mode</th>
            <th>Passed</th>
            <th className="text-right">Median</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th className="py-1 font-normal">UI only</th>
            <td>5/5</td>
            <td className="text-right">14.44 s</td>
          </tr>
          <tr>
            <th className="py-1 font-normal">Tools on (closest to Free choice)</th>
            <td>5/5</td>
            <td className="text-right">9.45 s</td>
          </tr>
        </tbody>
      </table>
      <p>
        Median time was 34.5% shorter with tools enabled. Four of five agents used a shopping tool.
        One used only the UI. Because agents could choose their route, this matches Free choice more
        than Tools first.
      </p>
      <p className="text-muted my-3">
        Each trial used a fresh agent and Chromium page on a local production build. A browser
        bridge exposed page controls and, when enabled, native shopping tools. Both modes used timer
        tools. These results cover one task and include model and browser delays.
      </p>
    </details>
  );
}
