# Groww Paths

[Open the simulation](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/) · PMx 2027 Round 1 · Independent student prototype

Use fictional values only. No account connection, transactions, personal advice or guarantees. No live model calls. Notes and listing images are processed locally. A saved plan survives reloads in the same tab. Reset clears it. **My plan** starts with a blank goal. **[Judge demo](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/?review=1&case=aarav)** opens Aarav’s saved plan from the brief (p. 12). Select **Try One Bad Month** to check the payment timing, or **Cases** for other examples. Switching views retains unfinished inputs in memory. Restarting the demo leaves the personal plan alone. The [competition cases](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/?review=1) use a separate workspace.

## Follow one goal

Describe a purchase, fee or other goal due in 6–36 months, or enter it manually. Confirm the cost, deadline, savings and monthly limit. Review the allocation, then record deposits from the plan. One Bad Month uses your next payday. If a payment falls short, compare recovery options and review any change. Try Your Future checks the costs after the goal. Preview payment day without posting the remaining deposits. Return to the plan or continue to its due date one month at a time.

## Start locally

Use Node.js 22 or newer. Run `npm start` from this directory and open [the local app](http://127.0.0.1:4091/). No API key or npm dependencies are needed. An HTTP server is required.

## Verify

- `npm test` checks the Worker, allocation logic and independent Python decimal cash flows.
- `node scripts/scenarios.mjs --export` refreshes the figures in engine/scenarios.json.
- With the server running, install Playwright for Python and its Chromium browser, then run `python3 tests/browser.py`. Set CHROME to a local Chromium executable if preferred. The script tests three viewport widths.
- `engine/policy.js` supplies a single calculation policy to client previews and server evaluations. `server/handler.js` validates plan inputs, reviews proposals and checks approval against a fresh calculation. Simulation requests are stateless. The service provides consistency checks, not identity verification or financial authorisation.

## Test the decisions

Open the competition link above and select **The fourth deposit**. Compare the loss on the existing ₹49,000 with the loss after adding another ₹3,000. Edit, decline or approve a future deposit. Use Kabir’s laptop to compare an actual change to the holdings with a decision to keep them. Use One Bad Month to check whether a refund was already counted.

The original Python prototype and generated HTML are preserved in version history. They are superseded.
