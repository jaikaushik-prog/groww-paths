# Groww Paths

**Can I still buy the bike on time if I send money home today?**

Groww Paths helps first-time earners in India decide what to save today, where to keep it and when a change can still rescue a purchase.

*PMx 2027 · Round 1 · UDGAM, IIT Guwahati*

**[Open the live demo ↗](https://jaikaushik-prog.github.io/groww-paths/)** · [All eight screens](docs/Walkthrough.md) · [Check the maths](docs/Decisions.md) · [Run the tests](docs/Verification.md)

**Start here.** Open **Demo scenarios → One Bad Month** and switch **Before sending** to **After sending**. Aarav still has ₹3,700. Why does the amount he can put towards his bike change?

No sign-in or installation. For offline use, [download the ZIP](https://github.com/jaikaushik-prog/groww-paths/archive/refs/heads/main.zip), extract it and open **groww-paths-main → index.html** in Chrome or Edge.

![Aarav’s bike, month 12. With ₹3,700 left before a ₹3,000 family payment, he can deposit ₹700. If the balance already reflects the payment, his ₹3,000 monthly limit fits. A pending ₹2,300 refund is excluded in both cases.](docs/one-bad-month.png)

## Try changing one fact

Each example starts fresh. Try these in any order from **Demo scenarios** in the top right, labelled **Demo** on a phone.

| Open | Change one thing | Watch what happens |
|---|---|---|
| **One Bad Month** | Switch **Before sending** to **After sending**. | The amount that fits changes from **₹700 to ₹3,000**. No deposit is recorded. |
| **Pay rises by 20%** | Choose **Check my new limit**, enter ₹4,500, confirm the reserve stays intact and select **Compare start dates**. | Month 14 leaves **₹927.10**. Starting in month 15 falls **₹610.40 short**. The raise alone changes nothing. |
| **Allocation change · Kabir’s laptop** | Choose **Edit stress test → 15% fall · ₹1,500 saved**. Only the deposit changes, from ₹0 to ₹1,500. | **Move ₹10,000** becomes **Keep the current split**. That ₹1,500 covers the gap in the stress test. |

Record ₹700 in month 12 and Aarav’s gap grows by **₹2,369**. The missing ₹2,300 would have earned another ₹69. [Try it step by step](docs/Walkthrough.md).

**Test consent.** In Kabir’s ₹0 case, press **Decline**. He keeps ₹20,000 in equity. Approve in a fresh run and only ₹10,000 stays invested. His next ₹3,000 still goes to savings.

## Why Aarav starts with a shortfall

Aarav is 23 and earns ₹35,000 a month in Indore. He has ₹40,000 for a bike, a separate emergency fund and exactly 24 months. He can add ₹3,000 a month. Today’s ₹1,20,000 bike could cost **₹1,32,300** at 5% annual price growth.

| If every deposit arrives | At month 24 | Still needed |
|---|---:|---:|
| No return | ₹1,12,000.00 | ₹20,300.00 |
| Savings at 3% | ₹1,16,520.85 | **₹15,779.15** |
| All debt at an assumed 7% | ₹1,22,706.85 | **₹9,593.15** |

Even the debt illustration misses the deadline. Aarav hasn’t said how much he can afford to lose or how much risk he wants. The starting plan keeps both his ₹40,000 and his next ₹3,000 in savings. It assumes no fixed equity return.

[Follow the calculation](docs/Decisions.md) · [Inspect the allocation policy](prototype/engine/engine.py) · [See the exact scenario outputs](prototype/engine/scenarios.json)

## Explore the rest of the journey

- **Create a goal.** Edit the bike note, use a sample voice transcript, [try this fictional listing](prototype/scripts/listing-example.png) or enter the details yourself. Confirm the full price, date, monthly limit and protected reserve.
- **Track what arrived.** Save a plan, update the price or record an actual deposit. A reminder never adds money to the ledger.
- **Recover after a setback.** See how much of the gap was already there. Keep the plan or preview a change using money that has actually cleared.
- **Try Your Future.** Work backwards from a monthly priority. In the default example, replacing eight of ten auto rides preserves ₹800 after bike costs. The check stops when more answers cannot change the result.
- **Check the finish.** Jump to the payment date from a saved goal. Verify accessible funds and the final bill. Payment and collection are recorded separately.

## Where AI fits

The demo reads screenshots on-device, uses rules for short notes and offers sample transcripts. The separate [AI experiment](prototype/ai_bridge.py) drafts fields for review. No live language model runs in the demo. Users confirm the facts and fixed rules calculate the amounts.

Would a draft help people enter the right amounts faster than a form? That still needs a user test. [See what we verified](docs/Verification.md).

---

Student prototype for the Groww case. Independent of Groww. All examples are hypothetical. No funds move and no investment advice is provided. Reload to reset the session.

Case inputs and shocks follow the **PMx 2027 Round 1 problem statement**, pp. 12–13. The family transfer, reimbursement, higher contribution limit and Kabir’s laptop are separate illustrative scenarios. [Assumptions and source notes](docs/Decisions.md) · [Asset credits](docs/Verification.md#credits)
