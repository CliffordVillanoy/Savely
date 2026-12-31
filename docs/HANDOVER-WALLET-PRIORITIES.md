# Wallet priorities

The architect approved proceeding with the six high-priority Wallet features and refining them during review. Start with payday and Undo. The [26 screen pairs](design/wallet-priorities.html) use sample dates and amounts. Use the [existing payment rules](HANDOVER-DUES.md) for Wallet and Dues. No release is requested.

## First review · Payday and Undo

**#01 Payday** · Pairs 1–2 and 7–19. Offer setup once. Support twice a month, every two weeks, weekly, monthly and custom dates. Show the next date before saving. Clamp missing dates to month-end. No fixed payday offers month-end planning. Skip leaves Wallet unchanged and removes the prompt. Allow setup, edits and hiding through Settings → Payday. Never add income or reset a monthly budget automatically. On payday show a budget review instead of dividing by zero.

**#07 Undo** · Pairs 1–6. Offer Undo above the tab bar for saving a schedule, hiding the estimate, adding or deleting an individual expense, and marking a bill or installment paid. Restore the actual previous state, including any previous schedule. Keep the latest action available for five seconds as a starting point, allowing extra time for accessibility. Announce the result and keep the last row reachable. The sample messages stay visible for inspection.

For a reversed payment, restore the occurrence, previous reminder preferences and eligible future notifications. Reverse only the associated change to Wallet. Never erase a preexisting expense matched to a due. Apply related database changes together, refresh totals, and guard against repeated taps or intervening edits. Keep confirmation for removing a recurring series or other irreversible operations. Never promise Undo for an operation that cannot be restored.

## Second review · One compact Wallet section

**#02 Daily estimate and #03 After dues** · Pairs 10–11, 14, 16–17, 20–22 and 25. Place one section beneath Savings and Expenses. Respect hidden amounts. Open the breakdown on tap. Use local calendar days from today through the day before payday, or through month-end inclusive for irregular income. Count each outstanding overdue or in-period occurrence once. Exclude paid and future out-of-period items. Keep the actual balance unchanged until payment. Show shortfall explicitly when dues exceed the balance.

Check Dec 23 with payday Dec 30. ₱14,800 less ₱4,199 leaves ₱10,601 over seven days. Round down to ₱1,514.42 per day using integer centavos. With month-end selected, nine days yield ₱1,177.88. Paying Internet reduces balance to ₱13,101 and outstanding dues to ₱2,500. The same ₱10,601 remains. Undo restores both figures.

## Third review · Purchase preview and suggestions

**#04 Can I afford it?** · Pair 26. Use a decimal keypad without steppers. Compare a trial purchase against the amount after dues. Show the remaining amount or shortfall. Reject invalid amounts. Keep the preview local and transient. Use “Try any amount. Your balance stays the same.”

**#05 Expense suggestions** · Pairs 23–24. Suggest recent local entries, keep manual entry available, and let users review and edit before saving. Offer a matching unpaid occurrence for confirmation. Reuse the existing Wallet and Dues payment path. A suggestion alone never posts an expense or creates a schedule.

Review each group in light and dark mode, at large text sizes and on a small phone. Verify skipped setup survives restart, dates roll across short months and years, hidden values stay masked, and repeated payment or Undo taps never duplicate entries. Sample screens illustrate states and do not persist transactions.
