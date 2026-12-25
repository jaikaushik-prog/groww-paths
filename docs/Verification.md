[Groww Paths](../README.md) / [Allocation decisions](Decisions.md) / [Live simulation](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/)

# Verification · 25 December 2026

## Reproduce the checks

Use Node.js 22 or later and Python 3. Run from the [prototype](../prototype) directory.

```sh
npm test
npm start
```

In another terminal, from the same directory, run the browser tests.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
```

The tests use http://127.0.0.1:4091/ by default. Set CHROME to select a specific Chromium executable. Use `node scripts/scenarios.mjs --export` to rebuild the [scenario data](../prototype/engine/scenarios.json) in rupees.

| Layer | What passed |
| --- | --- |
| [Engine and server](../prototype/tests/policy.test.mjs) | 10 groups including 155 combinations of horizons and shares, rejected approvals, loss limits, payment timing and independent shocks |
| [Independent Python check](../prototype/tests/independent.py) | Decimal growth factors applied separately to each deposit. Rechecked the seven Aarav cases, 12 salary start dates, debt losses, the reduced deposit and minimum monthly amounts |
| [Browser](../prototype/tests/browser.py) | All eight screens and ten review scenarios at 320, 390 and 1,366 px. Tested a user-entered laptop with recovery, a course with six actual deposits and a camera with a short final bill. Tested manual entry, a sample transcript, approval, decline, restoration after reload and isolated review mode. Checked on-device listing extraction at 390 px. |
| State checks | The same goal carries through the user journey. The preview does not add future deposits to the ledger. The browser tests check that the three goal names stay out of the financial API requests. |

## Interpreting the results

Month-end deposits begin earning in the following month. Interest on opening balances is credited at each 12-month anniversary. The purchase price grows at an assumed annual 5% from the dated quote. The standard bike illustration uses 3% savings and 7% debt before fees and tax. No forecast is made for equity. Different assumptions apply to the fixed-bill and zero-growth equity controls.

The automated checks establish reproducibility on these inputs. They do not measure real user outcomes, expected returns, regulated suitability or AI quality. The exchange-rate, early-lock and over-limit controls are calculation examples only. No exchange-rate feed or additional product journey is exposed. No live LLM was benchmarked in this release.

[Historical offline build and Python experiments](https://github.com/jaikaushik-prog/groww-paths/tree/3dfbeddbe9278d28ae7d9533aa33cd505a73b8a8) remain available for audit. The new prototype requires its server. Use the public app link or run the server locally.
