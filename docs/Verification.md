[Groww Paths](../README.md) / Verification

# Can you reproduce the demo?

For a product review, [open the live demo](https://jaikaushik-prog.github.io/groww-paths/) or [download the offline ZIP](https://github.com/jaikaushik-prog/groww-paths/archive/refs/heads/main.zip), extract it and open **index.html**. For a code review, the files below show how each decision is made.

GitHub Pages serves a copy of the root **index.html** from the **gh-pages** branch. The **main** branch holds the source, tests and documentation. Updates to **main** leave the published demo unchanged until the tested HTML is copied to **gh-pages**.

| Question | Start here |
|---|---|
| Where does the balance come from? | [Monthly ledger, goal price, timing and ride checks](../prototype/dist/math.js) |
| Which action actually changes the simulated plan? | [Eight views, confirmation, edit and decline](../prototype/dist/main.js) |
| Why hold, move or top up? | [Allocation, dated bills, stress checks and consent](../prototype/engine/engine.py) |
| Which numbers are predetermined? | [Scenario generation](../prototype/engine/run_export.py) and [14 exported cases](../prototype/engine/scenarios.json) |
| What does the browser recalculate? | [Browser arithmetic checks](../prototype/scripts/test-client.cjs) and [independent worked examples](../prototype/screen_examples.py) |
| What does AI do? | [Local image reading](../prototype/dist/ocr.js), [experimental note adapter](../prototype/ai_bridge.py) and [experimental listing adapter](../prototype/listing.py) |

## One command after setup

Use Python 3.11 or newer and Node.js 18 or newer. From the repository root, install the Python dependencies in a virtual environment. The browser app needs neither runtime.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r prototype/requirements.txt
python prototype/verify.py
```

On Windows PowerShell, activate the environment with `.\.venv\Scripts\Activate.ps1`, or call `.\.venv\Scripts\python.exe` directly in the last two commands.

[The verifier](../prototype/verify.py) copies the source to a temporary directory, runs the checks, regenerates the scenario data and rebuilds the self-contained HTML. It compares the outputs byte for byte with the committed files. A mismatch or failed check exits unsuccessfully. No model credentials are needed.

## What was checked

| Layer | Result for v2 |
|---|---|
| Python engine | 56 tests passed, including loss limits, timing, coverage, consent and comparisons with the earlier solver. |
| Input boundaries | 21 tests passed with fictional data and mock responses. |
| Browser maths | 160 checks passed in Node, including an independent two-year formula. |
| UI journeys | The same 422 assertions passed in six Chrome runs. The source build ran at 320, 390, 430 and 1,440 px wide. The standalone file ran at 390 and 1,440 px. |
| Screenshot reader | A fictional [sample listing](../prototype/scripts/listing-example.png) returned ₹1,20,000 and 24 months with the embedded reader. |

The browser tests are separate from the one-command check. They exercise the actual controls in same-origin frames and report layout warnings. They do not measure human comprehension, investment outcomes or model accuracy.

<details>
<summary><strong>Repeat the browser checks locally</strong></summary>

From the repository root, prepare a disposable directory in a POSIX shell. The server listens on your computer only.

```sh
mkdir -p qa-site
cp -R prototype/dist/. qa-site/
cp index.html qa-site/v2-test.html
cp prototype/scripts/journey-qa.html qa-site/qa.html
python prototype/scripts/reader-check.py index.html qa-site/reader-test.html
python -m http.server 8000 --bind 127.0.0.1 --directory qa-site
```

Open [the local QA page](http://127.0.0.1:8000/qa.html). Run **Run UI journeys**, then **Test embedded reader**. Check the logs for overflows, tap targets and button visibility. Stop the server with Ctrl+C.

</details>

## Data and AI boundaries

The interactive app uses local JavaScript, a Tesseract image reader and a limited text parser. Voice input uses preset transcripts. In the live demo, an ambiguous amount should be checked manually. A user can always edit or decline.

The Python engine generates the reference cases in advance. The browser recalculates edited savings timelines and uses the exported cases to demonstrate portfolio decisions. It does not run a live portfolio optimiser. The Python model adapters are separate experiments. They require an explicitly supplied client and can only produce draft inputs. The proposed test is to compare user correction time and amount errors against a simple form.

The engine represents asset amounts in **savings, debt, equity** order. Inputs use whole rupees and basis points. Monetary fields in the scenario export are paise. The browser divides by 100 before display. See [the calculations](Decisions.md) for timing assumptions.

## Credits

- Original bike illustration and interface for this PMx exercise. The diagram in the README reuses the [bike artwork](../prototype/dist/assets/bike.svg).
- [DM Sans licence](../prototype/dist/assets/font-license.txt) · [Lucide and icon licences](../prototype/dist/assets/icons-license.txt) · [OCR licence](../prototype/dist/assets/ocr-license.txt).
- The organisers’ brief is referenced by page in the [decision notes](Decisions.md). The project is an independent simulation for a competition.
