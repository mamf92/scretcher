export default function HowToTest() {
  return (
    <details name="help" className="border-line mt-4 border-t text-sm">
      <summary className="py-3 font-semibold">What you need</summary>
      <p>
        <strong>Run 1</strong> works with any assistant that can click on a live page, such as{' '}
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
        <strong>Run 2</strong> needs a recent Chrome and an assistant that can call WebMCP tools.
        Try the full prompt in Claude Code with{' '}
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
        Check the totals yourself. Results stay in the tab where the test ran, so export them before
        closing it.
      </p>
    </details>
  );
}

export function Results() {
  return (
    <details name="help" className="border-line mt-4 border-t text-sm">
      <summary className="py-3 font-semibold">Benchmark results · 10 verified runs</summary>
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
            <th className="py-1 font-normal">Tools on</th>
            <td>5/5</td>
            <td className="text-right">9.45 s</td>
          </tr>
        </tbody>
      </table>
      <p>
        Median time was 34.5% shorter with tools enabled. Four of five agents used a shopping tool.
        One used only the UI.
      </p>
      <p className="text-muted my-3">
        Each trial used a fresh agent and Chromium page on a local production build. A browser
        bridge exposed page controls and, when enabled, native shopping tools. Both modes used timer
        tools. These results cover one task and include model and browser delays.
      </p>
    </details>
  );
}
