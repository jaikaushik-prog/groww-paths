[Groww Paths](../README.md) / [Walkthrough](Walkthrough.md) / [Testing](Verification.md)

# What makes the next deposit change course?

All rupee figures describe fictional users. These are prototype design choices. The competition brief specifies the baseline on pp. 12–13 and calls for the allocation reasoning on p. 9. The loss tests, caps and preference checks below are modelling assumptions.

### 1. Establish what the person could lose and what they would accept

First calculate a savings-only result with one reduced future deposit. Test each possible payday and take the lowest outcome. Capacity equals any surplus above the bill in that case plus confirmed, uncommitted backup. Emergency money, borrowed money and balances already in the goal are excluded from backup. Ask separately for the maximum acceptable fall from the projection. Apply the lower limit. Zero or an unknown answer blocks new risk. Backup never enters the projected balance.

### 2. Show a feasible alternative when it changes a decision

Compare money held and future deposits separately. Keep savings if they cover the bill under the tested conditions. With an uncovered bill and explicit risk limits, a debt comparison has to outperform savings after the 3.5% fall, respect the loss budget and preserve at least the tested savings benchmark up to the bill. A separate 10% debt fall checks a more severe outcome against available backup. These stresses are illustrative and have no assigned probability. A remaining shortfall is shown explicitly.

Whole-rupee search can find the smallest amount that covers a stressed bill using the earliest eligible deposits. Shares are comparison shortcuts. Choice and approval are separate. A savings shortfall alone never authorises debt or an equity purchase.

### 3. Distinguish a new plan from an inherited one

The ₹1,07,000 example uses a fixed bill at month 24. A new saver with ₹40,000 can cover it at ₹2,732 a month in savings even after one missed payment. The example in **The fourth deposit** instead starts with ₹40,000 already invested in debt plus three ₹3,000 deposits. This saver previously accepted a ₹2,000 fall.

| Decision about month 4 | Held in debt today | Month 4 to debt | Projected debt loss at 3.5% |
| --- | ---: | ---: | ---: |
| Continue | ₹49,000 | ₹3,000 | ₹2,077.16 |
| Redirect the full deposit | ₹49,000 | ₹0 | ₹1,959.57 |
| Largest split inside the limit | ₹49,000 | ₹1,031 | ₹1,999.98 |

Both comparisons assume all later deposits go into savings. The stress applies to **projected debt value at the payment date**. The simpler switch gives up ₹208 in illustrative growth. Nothing already held is sold. The approval screen allows edits and decline.

### 4. Use the same numbers for previews and approvals

Client previews, scenario exports and the server run [one policy](../prototype/engine/policy.js). The server recalculates a proposed change after every edit and checks that the final approval matches it. The service holds no trading permissions or user accounts.

- **Time.** Compare each ₹1 deposit in debt after stress with savings at the same date. At 7% versus 3%, month 12 is the last eligible deposit for the 24-month example. A cut to 6.5% from month 7 moves the cutoff to month 11. No new equity return is assumed.
- **Equity.** Kabir has ₹47,000 cash and ₹20,000 equity against a protected ₹80,500 bill including a ₹500 cushion. With a missed deposit and a 15% fall, move ₹10,000 in the simulation. With ₹1,500 on that payday, hold. At 20% and 30% with a missed deposit, move ₹12,500 and ₹15,000 respectively. Protect future payments first and sell only the excess in a reviewed illustration.
- **Income and quotes.** A pay rise requires a separately confirmed limit. The old and revised prices never compound on top of each other. A reimbursement marked included, unclear or cancelled cannot count again. A pending refund affects only a conditional later estimate. Record one actual deposit.

See [the verification record](Verification.md) for scope and limitations.
