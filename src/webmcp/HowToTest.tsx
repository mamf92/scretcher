export default function HowToTest() {
  return (
    <details className="border-line mb-4 border-y text-sm">
      <summary className="py-3 font-semibold">How to test with Claude or another assistant</summary>
      <ol className="mb-3 list-decimal space-y-2 pl-5 leading-relaxed">
        <li>
          Open the assistant in this tab. For Claude, use the{' '}
          <a
            className="text-link"
            href="https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome"
            target="_blank"
            rel="noreferrer"
          >
            Claude in Chrome extension
          </a>{' '}
          on a supported paid plan. Open its side panel and allow access to this site. A link in an
          ordinary chat won’t give it control of this tab.
        </li>
        <li>
          Choose <strong>UI only</strong>, enter a model label and task, then select{' '}
          <strong>Copy prompt</strong>. Paste it into the assistant and send. It should start the
          timer, shop and stop the timer. You can also use the buttons yourself.
        </li>
        <li>
          Check the cart and expand the latest run. Restore the original cart and return to the same
          page. Start a fresh assistant conversation in this tab, turn <strong>Tools on</strong> and
          repeat with the same prompt.
        </li>
        <li>
          Compare the results. A browser can register tools even if your assistant cannot use them.
          Zero shopping calls means no shop tool was invoked during that run. Timer calls never
          count.
        </li>
      </ol>
      <p className="text-muted mb-3">
        No API key is needed here. Keep private details out of prompts. This tab keeps up to 10
        completed runs. Export before closing it. The cart is stored separately and can persist
        across tabs.
      </p>
    </details>
  );
}
