export default function HowToTest() {
  return (
    <details name="help" className="border-line mt-4 border-t text-sm">
      <summary className="py-3 font-semibold">How to test with Claude or another assistant</summary>
      <p>
        Use an assistant with browser control, such as the{' '}
        <a
          className="text-link"
          href="https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome"
          target="_blank"
          rel="noreferrer"
        >
          Claude in Chrome extension
        </a>
        . Paste the prompt and allow access to this tab.
      </p>
      <p className="mt-2">
        The assistant selects each mode, starts and stops the timer and resets the cart between
        runs. Check the totals yourself. Later runs can benefit from practice.
      </p>
      <p className="mt-2">
        WebMCP needs both a{' '}
        <a
          className="text-link"
          href="https://developer.chrome.com/docs/ai/webmcp"
          target="_blank"
          rel="noreferrer"
        >
          compatible browser
        </a>{' '}
        and assistant access. Tools required checks for native cart updates and a final{' '}
        <code>get_cart</code> call. Timer calls don’t count.
      </p>
      <p className="mt-2">
        No key needed. Avoid private data. Export results before closing this tab.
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
