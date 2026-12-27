# Groww Paths

**[Watch the 70-second video ↗](https://jaikaushik-prog.github.io/groww-paths/demo/)** · **[Open the planner ↗](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/)** · **[Open Aarav’s demo ↗](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/?review=1&case=aarav)** · [Walk through all eight screens](docs/Walkthrough.md) · [Reproduce the numbers](docs/Verification.md)

*PMx 2027 · Round 1 · UDGAM, IIT Guwahati · Independent student project*

### Start with a goal. Follow it all the way to payment.

Open the planner and describe a goal due in 6–36 months. You can type a sentence, read a cropped listing on your device or enter the details yourself. Confirm the full price, the amount you already have and what you can spare after bills. The same goal carries through every decision.

| Where you are | What you can check |
| --- | --- |
| **Before you commit** | Does your monthly budget cover the estimated future cost? Where would your savings and next deposit go? |
| **On a tight payday** | How much can you put aside after an outstanding payment? Has a reimbursement already been counted? |
| **After a smaller deposit** | What would restore the original projection? How much would actually fund the goal? Compare start dates within a budget you confirm. |
| **Before a change** | Compare keeping the current plan with accepting a revision. Edit, decline or approve it in the simulation. |
| **At the finish** | Check recurring costs, then preview payment day. The preview leaves your real progress in the simulation unchanged. You can also record each month and check the final bill at the deadline. |

### For PMx reviewers

**[Open the separate case library ↗](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/?review=1)**

Select **Judge demo** to open Aarav’s 24-month bike plan (brief, p. 12). Start with **Try One Bad Month**, then switch the family payment from **Before sending** to **After sending**. Or use **Cases** for the scenarios on p. 13 and the separate allocation examples. **My plan** keeps your own work in place while you explore.

Here are four decisions to test.

- **One Bad Month** — Switch between before and after a family payment. The same balance can support ₹700 or ₹3,000.
- **The fourth deposit** — Review why the next deposit changes while ₹49,000 already invested stays in place. Compare ₹1,031 and ₹1,032 against the ₹2,000 stress limit.
- **Kabir’s laptop** — Edit a missed deposit to a ₹1,500 contribution. The proposed ₹10,000 move becomes a hold.
- **Pay rises by 20%** — Confirm a monthly ₹4,500 limit. Compare the last start date that works with the following month.

[Allocation decisions](docs/Decisions.md) · [Single calculation policy](prototype/engine/policy.js) · [Scenario results](prototype/engine/scenarios.json)

### What runs

The server calculates plans and rechecks changes at approval. Local previews share the same policy. The goal name stays in the current tab. Images and short notes are processed locally, with editable drafts and a sample voice transcript. No live language model, account connection, trading or transfer. Use fictional numbers only. The estimates exclude taxes and fees. This is an educational concept independent of Groww.

Run locally with Node.js 22+ and Python 3. From the repository root run `cd prototype`, then `npm start`. Open [localhost](http://127.0.0.1:4091/) for the main product or [review mode](http://127.0.0.1:4091/?review=1) for the competition scenarios.

[Previous release](https://github.com/jaikaushik-prog/groww-paths/tree/43fb76e4b3e1531db87b05370e34b96ea13a0f79)
