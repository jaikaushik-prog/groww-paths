[Groww Paths](../README.md) / Walkthrough

# Take Aarav from the bike listing to a decision

[Open the live demo](https://jaikaushik-prog.github.io/groww-paths/) or open **index.html** from the extracted [offline ZIP](https://github.com/jaikaushik-prog/groww-paths/archive/refs/heads/main.zip). Use fictional values. **Reset demo**, beside the Demo menu, returns you to the first screen. Reloading also clears the session.

The eight screens are reusable. A normal first visit ends at **My bike**. You can return later to record a deposit, compare a change or check ownership costs.

## First visit

| Screen | Try it | What to look for |
|---|---|---|
| **1 · Goal capture** | Keep the note or choose **Voice sample** and try the Hinglish transcript. Select **Review details**. | The price and time appear separately. A different purchase such as a camera is outside this bike flow. An unread date needs manual confirmation. |
| **2 · Confirm details** | Choose **Yes** for insurance and registration. Leave ₹40,000 and ₹3,000 as entered. Confirm that emergency savings are separate. Select **Check my plan**. | Try **Unsure** instead. You can see a draft estimate, but cannot save an unconfirmed bill. |
| **3 · Feasibility** | Compare the savings and debt gaps. Open **How we calculated this**, then choose **Save plan**. | The ₹40,000 held now and the next ₹3,000 deposit have distinct columns. The comparison cannot trigger a switch. |
| **4 · My bike** | Check the balance and open **Record what arrived**. Cancel without entering a value. | Only money already held fills the progress bar. Cancelling leaves the balance and the month unchanged. |

**Try a screenshot.** Save the [fictional sample listing](../prototype/scripts/listing-example.png) and select **Screenshot** on screen 1. Choose the image. Review ₹1,20,000 and 24 months. If the reader cannot isolate a price, enter it manually.

## The difficult month

### 5 · One Bad Month

From the saved bike, choose **One Bad Month**. The month 12 rehearsal assumes 11 previous full deposits. The balance is ₹3,700 after other bills. ₹3,000 goes home, and work still owes Aarav ₹2,300.

1. Toggle **Before sending** and **After sending**. The result changes from ₹700 to ₹3,000. The refund remains pending.
2. Return to **Before sending**. Select **Save a check for day 20**. Check that the receipt says no deposit was recorded. This check exists only inside the simulation.
3. Select **Record month 12 total**, choose **₹700** and confirm. If the whole ₹3,000 arrived instead, you would record ₹3,000 once as the total.

### 6 · Goal recovery

The original gap was ₹15,779.15. After recording ₹700 the gap is **₹18,148.15**. Only ₹2,369 came from this month. The breakdown shows ₹2,300 less deposited and ₹69 less interest.

Select **Keep my plan** to leave future deposits unchanged. Alternatively, explore **I received extra money**. Compare none, half or all of a cleared amount. Unconfirmed cash cannot be applied. At month zero the same choice edits starting savings, so the amount enters the plan once.

### 7 · Review a change

There are two different decisions on this screen. Try them independently through **Demo scenarios**.

**Aarav changes future deposits**

1. Choose **Pay rises by 20%**. This case starts after twelve full ₹3,000 deposits. It does not inherit the ₹700 example.
2. Open **Check my new limit**. Enter ₹4,500 and confirm only for this fictional budget.
3. Select month 14. Open the missed-deposit explanation, then **Review month 14 start**. Both views show a ₹3,685.40 gap if the first higher deposit is missed.
4. Compare accepting with declining. Accepting keeps ₹77,695 already held and ₹3,000 in month 13. The new monthly total applies in months 14–24. Declining preserves the prior plan.

**Kabir changes existing holdings**

Open **Allocation change · Kabir’s laptop**. Compare the result with no move, a ₹10,000 move and an all-savings portfolio. Choose **Edit stress test** to compare a smaller deposit with a fully missed one. The 30% downside case proposes moving ₹15,000. The 15% fall with a ₹1,500 deposit needs no move.

Try **Decline** before approving the simulation. The screen displays what remains invested and what future deposits will do. Use **Return to Aarav** to leave the example.

### 8 · Try Your Future

Start from **Demo scenarios → Aarav’s saved bike → Try Your Future**. Select **Check my ten rides**. An auto ride costs ₹150 in the example and a bike ride costs ₹50. Eight switches free ₹800. Three decisions to keep the auto make eight switches impossible. Both paths can finish early.

Both choices have equal visual weight. Edit the running costs or undo a ride. Return to the bike and check the saved balance. It should be unchanged.

## What happens at the deadline?

From **My bike**, open **Demo scenarios → Jump to my payment date**. Resolve any pending check first. The jump assumes the remaining deposits arrive.

- With the original plan, the estimated bill exceeds cash available. Leave the goal open.
- After approving the separate ₹4,500 plan from month 14, the estimate leaves ₹927.10. Verify a fictional final bill and access to the money. Try **Payment is uncertain** before reporting payment outside the simulation. Mark collection separately.

[See the case calculations and market events](Decisions.md) · [Reproduce the tests](Verification.md)
