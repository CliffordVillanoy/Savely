# Recent Expenses · Scheduled and paid transactions

Requested for implementation after the current Development task. [Open the nine screen pairs](design/recent-expenses.html). These are independent examples using test dates. Preserve the existing [payment safeguards](HANDOVER-DUES.md#wallet-and-dues-integration) and [Wallet analytics](HANDOVER-WALLET-ANALYTICS.md).

## Report to reproduce first

Testers saw December 29 under Installments (₱1,060) and Bills (₱500) when entering January obligations. The screenshot does not establish whether they saved a schedule or confirmed a payment. Reproduce both paths in Dues and Wallet, including an existing recurring plan. Check the occurrence ID, linked expense and actual payment date. Report whether the cause is a posting error, an ambiguous action, legacy records or a combination. Preserve legitimate historical payments.

## Required behavior

- Pairs 1–2 and 9. Scheduling in December for January creates an unpaid January occurrence. Keep December Recent Expenses, See all, spending analytics and posted balance unchanged. Show the selected due month in Dues and a brief confirmation such as “Scheduled for January 15. Your balance stays the same.” No extra confirmation dialog. Scheduling tracks a due locally and never initiates a bank payment.
- In Wallet, distinguish **Schedule in Dues** from **Record a payment** for bills and installments. Reuse existing forms, preserving entered fields. Only offer scheduling when relevant. Keep ordinary expenses quick to save. An optional due date alone never confirms payment. Respect the Every month and Monthly installment settings and existing schedule matching.
- Pair 3. On January rollover show unpaid items in January Dues. Do not add them to actual transaction history automatically. Reserve each once in After dues when it enters the active planning window, including cross-month windows. Never deduct from the posted balance before payment. With planning off or skipped keep the existing Wallet layout.
- Pairs 4–5. On payment use Paid on for the Wallet month. Reuse a confirmed matching expense or create one, mark just that occurrence paid and update reminders. Show the paid expense once. A fully paid month has no remaining reservation for those items.
- Pairs 6–8. When payment and due months differ, show “This payment will appear in your December Wallet.” above the confirmation action. Derive the month from Paid on, refresh when changed, and show both years in details. For an existing payment explain that the balance stays unchanged. Never move a real December payment into January or post it twice.
- In Recent Expenses and history use “Paid Dec 29 · Due Jan 15” for cross-month payments, “Paid Jan 15” for same-month payments and the usual date for ordinary expenses. Use actual linked dates and user labels. Do not infer a due from the category alone. Keep separate rounded pills, matched icons, 6 dp gaps, signs, masking and newest-first ordering. Keep the existing edit path accessible. Show both dates and Wallet month in linked payment details.

## Acceptance checks

1. With December balance ₱14,800, schedule both January items. No new posted expenses. For January month-end planning with no intervening activity, After dues is ₱13,240 while the balance remains ₱14,800.
2. Pay ₱1,060 in January. Balance becomes ₱13,740 with ₱500 reserved. Pay the second item and verify ₱13,240 with nothing reserved. Check Undo, corrections, app restart and repeated taps.
3. In a separate run pay both early on December 29. December balance becomes ₱13,240. Both appear once in December and as paid in January Dues. January has no duplicate charges. Reverse the months to test late payment.
4. Verify unpaid overdue items, legacy entries, shorter months, year boundaries, masked amounts, both themes, long labels, narrow widths, larger text and screen-reader labels. Keep the upcoming due out of posted totals, widgets and exported transaction history until paid.
5. Report reproduction findings, tests, screenshots and outstanding device checks. This handoff does not request publication.
