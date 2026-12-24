[Groww Paths](../README.md) / Decision notes

# What changes the plan?

Aarav chooses a date and a monthly limit. The simulator checks what he can pay on that date and what would make the plan fail. All figures below are illustrations in Indian rupees.

## Aarav’s starting point

The PMx 2027 Round 1 brief, pp. 12–13, supplies the bike case, time horizon, starting savings, contribution, annual rate assumptions and shocks. Aarav is 23, lives in Indore and earns ₹35,000 a month. The fixed purchase date is 24 months away. A separate emergency reserve is excluded.

The example treats the initial ₹40,000 as available savings. We use month-end deposits. Interest accrues on each month’s opening balance and posts at the end of every 12th month. Only credited amounts are available. We ignore fees, taxes and exit loads as specified in the exercise.

| Check | Working | Result |
|---|---|---:|
| Future bill | ₹1,20,000 × 1.05² | ₹1,32,300.00 |
| Principal paid in | ₹40,000 + 24 × ₹3,000 | ₹1,12,000.00 |
| Savings after year 1 | ₹40,000 + ₹36,000 + ₹1,695 interest | ₹77,695.00 |
| Savings after year 2 | ₹77,695 + ₹36,000 + ₹2,825.85 interest | ₹1,16,520.85 |
| Savings gap | ₹1,32,300 − ₹1,16,520.85 | **₹15,779.15** |
| Hypothetical all-debt gap | ₹1,32,300 − ₹1,22,706.85 | **₹9,593.15** |

A 7% illustration adds ₹6,186 to the projected amount compared with savings. It still leaves the goal short. Debt funds can fall in value. Equity has no fixed return in this exercise.

**Why hold?** The default assumes no permission to introduce market risk. The amount Aarav could absorb and the amount he would accept are both unknown. The Python engine can evaluate a requested debt comparison once those answers are available. That separate control is outside the bike UI. The all-debt illustration is not an allocation approval.

[Browser ledger](../prototype/dist/math.js) · [Python policy](../prototype/engine/engine.py) · [Scenario inputs](../prototype/engine/cases.py)

## What each event does

Open each event separately in **Demo scenarios**. These cases return to the original assumptions before applying one shock.

| Event | Effect | User decision |
|---|---|---|
| Equity falls 15% in month 18 | No direct loss. Aarav holds ₹95,695 in savings and ₹0 in equity. | Hold. No transfer to approve. |
| Equity rises 25% by month 12 | ₹77,695 is about 59% of the bill. Zero equity means no direct gain. | Hold. This mix does not produce the brief’s near-target outcome. A separate control tests reaching the target early. |
| Bike price rises 10% in year 1 | The new quote is ₹1,32,000. One further year at 5% makes the bill ₹1,38,600. The gap grows to ₹22,079.15. | Review the increase. Keep the limit or use confirmed extra funds. |
| Policy rate falls 0.5 percentage points in month 6 | We model debt at 6.5% from month 7 and savings still at 3%. The hypothetical debt gap rises to ₹10,249.82. | Hold. The assumed savings rate is unchanged. |
| Salary rises 20% in month 12 | Salary rises to ₹42,000. The ₹3,000 contribution stays in place until a new limit is confirmed. | Compare feasible start dates before approving. |
| Job loss interrupts two deposits | Months 12 and 13 contribute ₹0. The month 14 restart at ₹3,000 leaves ₹21,951.65 short. | Keep essential cash available. No automatic catch-up or increased risk. |

The [14 scenario records](../prototype/engine/scenarios.json) include additional controls outside the interactive demo. For example, a change in the exchange rate raises the implied course bill to ₹52,000. The confirmed all-in invoice of ₹51,100 replaces that estimate once. The laptop and course controls are fictional extensions.

## One bad month and one last payday

The transfer and reimbursement are added scenarios. For a balance taken **before** the transfer, deduct the entire family bill first. For an **after** balance, it has already been deducted. Cap a deposit at the monthly limit and never count a pending refund as cash.

| Month 12 deposit | Extra gap from this month | Gap at month 24 |
|---|---:|---:|
| ₹0 | ₹3,090.00 | ₹18,869.15 |
| ₹700 | ₹2,369.00 | ₹18,148.15 |
| ₹3,000 | ₹0.00 | ₹15,779.15 |

The ₹2,300 missed in month 12 would have earned ₹69 over year two. A different test starts with ₹2,000 before the ₹3,000 family payment. The ₹1,000 shortage must be covered first. Even after the ₹2,300 refund clears, at most ₹1,300 remains, assuming nothing else changes.

In the separate raise example, Aarav confirms a ₹4,500 monthly limit after twelve full deposits. Earlier months remain unchanged. Starting the higher amount in month 13 leaves ₹2,468.35. Month 14 leaves ₹927.10. Month 15 misses by ₹610.40. Missing month 14’s first higher payment costs ₹4,612.50 including interest and leaves a ₹3,685.40 gap.

## Why Kabir moves exactly ₹10,000

Kabir needs an ₹80,000 laptop and a ₹500 cushion in six months. He holds ₹47,000 in savings and ₹20,000 in equity. He can absorb ₹3,000 of loss and separately accepts up to ₹3,000. The stress case assumes a 15% equity fall, five full deposits, one missed deposit and no other growth.

| Before the hypothetical fall | Savings | Equity | What remains after the fall and five deposits |
|---|---:|---:|---:|
| Decline | ₹47,000 | ₹20,000 | ₹47,000 + ₹17,000 + ₹15,000 = **₹79,000** |
| Move ₹10,000 | ₹57,000 | ₹10,000 | ₹57,000 + ₹8,500 + ₹15,000 = **₹80,500** |
| Move everything | ₹67,000 | ₹0 | ₹67,000 + ₹15,000 = **₹82,000** |

The shortfall against the laptop **and cushion** is ₹1,500. Moving ₹10,000 before a 15% fall avoids ₹1,500 of loss. The policy retains the most existing equity that still covers ₹80,500 under this stress and fits both loss limits. Moving everything provides more protection but gives up all equity upside.

If the difficult payday contributes ₹1,500, the unchanged holdings already cover ₹80,500. Holding becomes feasible. Neither stress outcome is a forecast or a worst-case guarantee.

[Return to the walkthrough](Walkthrough.md) · [Reproduce every figure](Verification.md)
