import { Bars, Headline } from './Results';

export function Assistants() {
  return (
    <details className="text-sm">
      <summary className="py-3 font-medium">Which assistants work?</summary>
      <p>
        <strong>Without tools</strong> works with any assistant that can click on a live page, such
        as{' '}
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
        <strong>With tools</strong> needs a recent Chrome and an assistant that can call WebMCP
        tools. Try Claude Code with{' '}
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
        The prompts work in a browser assistant and in a separate app. An app may open its own
        browser window. Runs are saved in the browser where they happen, so look for the result
        there.
      </p>
    </details>
  );
}

export function Benchmark() {
  return (
    <>
      <h3 className="text-sm font-semibold">What we measured</h3>
      <Headline speed={{ ratio: 1.5, kind: 'faster' }} />
      <p className="mt-1">Median of 5 runs each way, all with the correct items.</p>
      <Bars
        rows={[
          { label: 'Without tools', ms: 14440, tools: false },
          { label: 'With tools', ms: 9450, tools: true },
        ]}
      />
      <p className="text-muted mt-4 text-sm">
        GPT-6.2 Sol on the shorter mouse and cable task. Tools were optional, and 4 of the 5 runs
        used them.
      </p>
      <details className="text-sm">
        <summary className="py-3 font-medium">How we tested</summary>
        <p>
          GPT-6.2 Sol at low effort added one Gaming Mouse and one USB charger cable for under $110.
          All ten carts and reported totals matched $105.98. No orders were placed. Median time was
          14.44 s without tools and 9.45 s with tools available, 34.5% shorter.
        </p>
        <p className="mt-2">
          Each trial used a fresh agent and Chromium page on a local production build. A browser
          bridge exposed page controls and, when enabled, native shopping tools. Both ways used
          timer tools. These results cover one task and include model and browser delays.
        </p>
      </details>
    </>
  );
}
