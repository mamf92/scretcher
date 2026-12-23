export default function HowToTest() {
  return (
    <details className="border-line mb-4 border-y text-sm">
      <summary className="py-3 font-semibold">How to test with Claude or another assistant</summary>
      <ol className="mb-3 list-decimal space-y-2 pl-5 leading-relaxed">
        <li>
          Use an assistant that can control a browser. For Claude, one option is the{' '}
          <a
            className="text-link"
            href="https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome"
            target="_blank"
            rel="noreferrer"
          >
            Claude in Chrome extension
          </a>{' '}
          on a supported plan. Allow access to this site.
        </li>
        <li>
          Enter a shopping task and choose <strong>Copy benchmark prompt</strong>. Paste it into
          your assistant. It will need an empty demo cart and one tab for both runs.
        </li>
        <li>
          The assistant shops using the UI first, stops the timer, then checks for native shopping
          tools before repeating the task. Browser registration alone doesn’t guarantee assistant
          access.
        </li>
        <li>
          Check both carts and the shopping call count. Timer calls don’t count. A second run may
          benefit from knowing the shop already.
        </li>
      </ol>
      <p className="text-muted mb-3">
        No API key needed. Keep private details out of prompts. Export your last 10 runs before
        closing the tab. The cart can persist across tabs.
      </p>
    </details>
  );
}

export function Results() {
  return (
    <details className="border-line mt-5 border-y text-sm">
      <summary className="py-3 font-semibold">Benchmark results · 10 verified runs</summary>
      <p>
        GPT-6.2 Sol at low effort added one Gaming Mouse and one USB charger cable for under $110.
        All ten carts and reported totals matched $105.98. No orders were placed.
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
