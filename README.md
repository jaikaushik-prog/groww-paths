# Groww Paths

**[Open the working prototype ↗](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/)** · [The eight screens](docs/Walkthrough.md) · [Check the numbers](docs/Verification.md) · [Allocation rules](prototype/engine/policy.js)

*PMx 2027 · Round 1 · UDGAM, IIT Guwahati · Independent student concept*

### The same ₹3,700 can leave ₹700 or ₹3,000 for a bike.

Aarav sends ₹3,000 home each month. Is the ₹3,700 he sees in his account from **before** the transfer or **after** it? A single answer changes what he can put away today. His employer also owes him money. Counting it twice would make the plan look healthier than it is.

[Open the simulation](https://groww-paths-pmx27.tanmandrill64.chatgpt.site/). Use the **Demo** menu at the top right for any of the decisions below. All the amounts are fictional. You can edit, decline or apply a change in the simulation. No account, upload or payment is required.

| Try this | Change one thing | Watch the decision |
| --- | --- | --- |
| **One Bad Month** | Switch from *Before sending* to *After sending*. | ₹700 becomes ₹3,000. A pending refund adds nothing today. |
| **One Bad Month** | Return to *Before*. Save the check and record ₹700. | The gap grows by ₹2,369. Catching up takes ₹3,195 a month. Buying on time takes ₹4,492. |
| **The fourth deposit** | Review the next ₹3,000 against a ₹2,000 loss limit. | Keep ₹49,000 in place. Redirect the deposit. Try ₹1,031 in debt, then try ₹1,032. |
| **Kabir’s laptop** | Edit the stress test from a missed deposit to a ₹1,500 payday. | A proposed ₹10,000 move becomes a hold. |
| **Pay rises by 20%** | Confirm ₹4,500 after bills and compare months 14 and 15. | A projected ₹927.10 surplus becomes a ₹610.40 shortfall. The start date matters. |

### Why the bike still falls short

Aarav starts with ₹40,000 and can set aside ₹3,000 monthly for 24 months. At 5% annual inflation the estimated bill is ₹1,32,300. At 3% his savings reach ₹1,16,520.85. Even an illustration with everything in debt at 7% falls ₹9,593.15 short. His salary, risk appetite and deadline cannot silently change to make the answer fit.

The **₹1,07,000** example is a different saver with an existing debt plan. A new saver with those cash flows could use savings alone. Kabir is a third case, with equity already held. Each scenario is isolated. **Demo → Return to my original demo** brings back the user’s plan.

### What actually runs

A server calculates plans, compares cash flows and checks an approval against the reviewed result. Client previews use the same [policy](prototype/engine/policy.js). Screenshots are read in the browser. Notes use limited patterns and voice uses sample transcripts. There is no live LLM, bank connection, trade or market feed. Use fictional data only.

**Run locally** with Node.js 22+ and Python 3. From this repository run `cd prototype`, then `npm start`. Open [localhost](http://127.0.0.1:4091/). For tests and the financial assumptions see [Verification](docs/Verification.md).

This is an educational simulation created for a competition. It is independent of Groww. Estimates are illustrative, before charges and taxes. Actual outcomes can differ.

[Earlier static prototype and research code](https://github.com/jaikaushik-prog/groww-paths/tree/3dfbeddbe9278d28ae7d9533aa33cd505a73b8a8) · [Current decision record](docs/Decisions.md)
