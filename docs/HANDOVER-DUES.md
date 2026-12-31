# Savely Dues · Approved UI handoff

The architect approved the Dues screens and the [Wallet and Dues integration](#wallet-and-dues-integration). Start implementation now. This approval includes the payment rules below and does not authorize a release.

Open the [approved Dues walkthrough](design/dues.html). Choose a pair, toggle Dark mode and use Reset pair to restore the sample. December 22, 2026 is the preview date. The sample data, dates and permission simulations are illustrative. Use real local records and calendar dates in the app.

## Screen map

| Pair | Left | Right |
|---|---|---|
| 01 | First visit with Add a due | Populated calendar with Up next |
| 02 | Bill or Installment chooser | New bill |
| 03 | First bill added | Bill details |
| 04 | New installment | First scheduled payment |
| 05 | Bills filter | Installments filter |
| 06 | Two payments on one date | Selected date with no payments |
| 07 | All monthly dues | Overdue bill |
| 08 | Confirm a payment | Paid item with Undo payment |
| 09 | Installment progress and history | Completed installment |
| 10 | Reminders off | One and three days before enabled |
| 11 | Reminder override | Notification permission unavailable |
| 12 | Approved compact reminders | Private reminders with names and amounts hidden |
| 13 | Empty previous month | Empty future month |
| 14 | Default installment reminders | Custom timing |

## Navigation and calendar

- Keep the floating bar with five equal tabs in order Wallet, Goal, Dues, Insights, Settings. Use the matched [Dues](../assets/icon/expenses%20icons/matched/dues.svg), [Bills](../assets/icon/expenses%20icons/matched/bills.svg) and [Installment](../assets/icon/expenses%20icons/matched/installment.svg) SVGs. Apply the two type icons consistently to the chooser, forms, rows and details.
- Retain Inter, 16 dp side margins, 20 dp cards, light and dark themes and accessible touch targets. Keep the header and calendar easy to scan. The bell opens Reminders. The plus opens the type chooser. Use a single Add a due action on first visit.
- All, Bills and Installments filter both the dates and the list. Show Sunday through Saturday. Outline today, fill the selected date and place small indicators under scheduled dates. Use amber for pending, red for overdue and green for paid. Give dates spoken counts and status labels. Keep amounts and text in the list.
- Tap a date to see its items. Tap again or choose Show upcoming to return to Up next. See all groups the month by Overdue, Upcoming and Paid. Keep the last row clear of the tab bar.
- For an empty month use “No scheduled payments” and “There are no bills or installments due this month.” Offer “Return to current month” outside the current month. Distinguish a first visit, an empty day and a fully paid month.

## Entry and payment flow

- Bills have an amount, name, due date, one-time or monthly repeat and Remind me. Installments have a monthly payment, name, first due date, payment count, calculated total and Remind me. Show Philippine pesos and preserve centavos.
- Show the due date, monthly amount, status and reminder on details. Follow the approved monthly focus below for recurring payments. Keep payment history available after completion.
- Mark as paid records a payment the user already made. Confirm the amount and date first. Support Undo payment. Never initiate a money transfer.

## Wallet and Dues integration

### Consolidated implementation scope

**Calendar header update** — Group the previous chevron, month and year, and next chevron tightly together at the center of the Dues calendar and all Wallet and Dues calendar pickers, including the next due date. Size the label to its text and place each 44 dp minimum touch area immediately beside it with no extra horizontal gap. Keep the group centered across month changes, long month names, large text and both themes.

Implement the full integration, finishing any ongoing task first. Consolidate the earlier follow-ups into this work. The following interaction details take precedence over older walkthrough labels and examples.

- The optional calendar picker for Bills and Installments uses **No due date** as a centered, medium-weight text button below the calendar. Use a transparent resting background without a pill, fill or border. Preserve the full-width 46 dp touch area, button semantics, visible focus and pressed feedback in both themes. Clearing returns to “Optional”, keeps Paid on and other fields intact and makes no ledger or reminder changes. Keep Cancel and Done. See [pair 02](design/wallet-dues-complete.html#2).
- Use the [monthly scheduling walkthrough](design/wallet-dues-every-month.html) for recurring entries. Show **Every month** for bills and **Monthly installment** for installments. Start off for new entries. Retain the optional current Due date. When enabled, show Next due date and Remind me. Default to the same day next month with month-end handling. Avoid redundant icons beneath amounts. With the toggle off, record a one-time payment without scheduling or a second reminder prompt.
- For installments, **Remaining months** counts future monthly payments after today’s payment. Use the enhanced picker with direct integer entry, minus and plus, presets of 3, 6, 9, 12, 18 and 24, and a live **Last payment due** calculated from the next date plus the selected count minus one month. The walkthrough uses 1–60 months. Validate before Done, retain the committed value on Cancel and return to the originating form. Recompute the final date after date changes. Keep schedule counts out of everyday monthly details.
- Record today's payment once. Show future occurrences unpaid in Dues until paid. Reuse a matching schedule with confirmation and prevent duplicate expenses, schedules and reminders. Stop after the final installment. Confirm before stopping future recurrence, preserving history and existing overdue items.
- Use familiar actions in the [payment correction walkthrough](design/wallet-dues-corrections.html). On a likely match offer **Save and mark paid** or **Save separately** from Wallet, and **Use this payment** or **Record a new payment** from Dues. Show **View payment** on paid details. Put **Change payment** under **Edit payment**. Replace visible Link and Unlink terminology throughout these flows. Show the old and new payment before confirmation. Switching between two existing Wallet records keeps both expenses and the balance intact. If the correct payment is missing, explain the effect of reopening the due before confirming. Preserve the origin-specific undo rules below.
- Test both categories, toggles off and on, clearing dates, changing the month count and cancelling, schedule reuse, corrections, final installment and stopping recurrence. Check small displays and both themes. Preserve the five-tab navigation and existing monthly timing and privacy rules.

**Deduct upon payment.** Each actual payment has one Wallet expense and at most one paid Dues occurrence. Either tab can start the flow. Scheduling, linking an existing expense and setting a reminder never deduct money. A payment counts toward Wallet and Insights once, on the actual payment date.

### Approved integration walkthrough

Open the [complete 66-pair walkthrough](design/wallet-dues-complete.html#1). Each numbered link opens a bill on the left and an installment on the right. This is the primary integration reference. Earlier walkthroughs are supplementary. Sample dates and amounts illustrate independent scenarios. Follow the written rules for behavior and persistence.

**Wallet · Add an expense**

- [01 · Wallet overview](design/wallet-dues-complete.html#1)
- [02 · Select a due date](design/wallet-dues-complete.html#2)
- [03 · One-time expense](design/wallet-dues-complete.html#3)
- [04 · Paid on and due date](design/wallet-dues-complete.html#4)
- [05 · Possible match](design/wallet-dues-complete.html#5)
- [06 · Save separately](design/wallet-dues-complete.html#6)
- [07 · Separate payment saved](design/wallet-dues-complete.html#7)
- [08 · No matching due](design/wallet-dues-complete.html#8)
- [09 · One-time expense saved](design/wallet-dues-complete.html#9)
- [10 · Paid on the calendar](design/wallet-dues-complete.html#10)
- [11 · Payment without recurrence](design/wallet-dues-complete.html#11)

**Wallet · Recurring payments**

- [12 · Enable monthly payments](design/wallet-dues-complete.html#12)
- [13 · Select the next due date](design/wallet-dues-complete.html#13)
- [14 · Remaining months picker](design/wallet-dues-complete.html#14)
- [15 · Review the schedule](design/wallet-dues-complete.html#15)
- [16 · Existing schedule found](design/wallet-dues-complete.html#16)
- [17 · Recorded in Wallet](design/wallet-dues-complete.html#17)

**Monthly payments in Dues**

- [18 · This month · Paid](design/wallet-dues-complete.html#18)
- [19 · Next month · Calendar](design/wallet-dues-complete.html#19)
- [20 · Next month · Payment details](design/wallet-dues-complete.html#20)
- [21 · Confirm next month’s payment](design/wallet-dues-complete.html#21)
- [22 · Next payment recorded](design/wallet-dues-complete.html#22)
- [23 · Final installment](design/wallet-dues-complete.html#23)

**Schedule changes**

- [24 · Stop future payments](design/wallet-dues-complete.html#24)
- [25 · Retain payment history](design/wallet-dues-complete.html#25)

**Dues → Wallet**

- [26 · First visit](design/wallet-dues-complete.html#26)
- [27 · Choose payment type](design/wallet-dues-complete.html#27)
- [28 · Add a scheduled payment](design/wallet-dues-complete.html#28)
- [29 · Reminder timing](design/wallet-dues-complete.html#29)
- [30 · Populated calendar](design/wallet-dues-complete.html#30)
- [31 · Upcoming payment](design/wallet-dues-complete.html#31)
- [32 · Confirm payment](design/wallet-dues-complete.html#32)
- [33 · Paid this month](design/wallet-dues-complete.html#33)
- [34 · Wallet after payment](design/wallet-dues-complete.html#34)
- [35 · View Wallet expense](design/wallet-dues-complete.html#35)

**Dues · Unpaid · Today is December 28**

- [36 · Due today · December 28](design/wallet-dues-complete.html#36)
- [37 · 1 day overdue · December 27](design/wallet-dues-complete.html#37)
- [38 · 5 days overdue · December 23](design/wallet-dues-complete.html#38)

**Wallet · Recording a payment on December 28**

- [39 · Paid on the due date](design/wallet-dues-complete.html#39)
- [40 · Paid 1 day after due date](design/wallet-dues-complete.html#40)
- [41 · Paid 5 days after due date](design/wallet-dues-complete.html#41)

**Existing Wallet payments**

- [42 · Possible match](design/wallet-dues-complete.html#42)
- [43 · Choose a payment](design/wallet-dues-complete.html#43)
- [44 · Use an existing payment](design/wallet-dues-complete.html#44)
- [45 · Different labels](design/wallet-dues-complete.html#45)
- [46 · Different amounts](design/wallet-dues-complete.html#46)
- [47 · No suitable payment](design/wallet-dues-complete.html#47)
- [48 · Paid on the calendar](design/wallet-dues-complete.html#48)
- [49 · Paid details](design/wallet-dues-complete.html#49)
- [50 · View payment](design/wallet-dues-complete.html#50)

**Correct a wrong payment**

- [51 · Review the wrong payment](design/wallet-dues-complete.html#51)
- [52 · Open correction options](design/wallet-dues-complete.html#52)
- [53 · Choose the correct payment](design/wallet-dues-complete.html#53)
- [54 · Confirm the correction](design/wallet-dues-complete.html#54)
- [55 · Updated payment](design/wallet-dues-complete.html#55)
- [56 · Correct payment not recorded](design/wallet-dues-complete.html#56)
- [57 · Return to the unpaid payment](design/wallet-dues-complete.html#57)

**Corrections and duplicate prevention**

- [58 · Edit the payment date](design/wallet-dues-complete.html#58)
- [59 · Corrected due](design/wallet-dues-complete.html#59)
- [60 · Updated Wallet receipt](design/wallet-dues-complete.html#60)
- [61 · Already paid](design/wallet-dues-complete.html#61)
- [62 · Confirm separate payment](design/wallet-dues-complete.html#62)
- [63 · Wallet history](design/wallet-dues-complete.html#63)
- [64 · Dues history](design/wallet-dues-complete.html#64)
- [65 · Undo a payment](design/wallet-dues-complete.html#65)
- [66 · Interrupted save](design/wallet-dues-complete.html#66)

### Wallet entry and icons

- Use Bills, Installments, Food, Transportation and Medicine in that order. Give Installments its own category across entry, history and Insights. Keep existing classifications intact. Use the matched Bills and Installment icons above.
- **Medicine change requested by the architect.** Use the [original medicine.svg](../assets/icon/expenses%20icons/medicine.svg) in the parent folder. Replace the heavier matched version in the shared icon map, including the embedded Medicine artwork in `src/ui/icons.ts`. Preserve the original paths and 32 × 32 viewBox. Tint with the current foreground for light, dark and selected states. Keep the category name and stored values unchanged.
- Only Bills and Installments show **Paid on** and **Due date** in the expense sheet. Paid on is the actual payment date. Due date is optional and shows “Optional” when empty. **No chevron** in either state. Keep the entire row tappable with an accessible button role, label, value and 44 dp minimum target. Open a calendar with Cancel, Done and No due date. Clearing a date leaves Paid on intact.
- Use “Add the due date to help match this bill.” or “Add the due date to help match this installment.” After selection show “Savely checks for a matching payment before saving.” Check even when skipped. The date alone never establishes a link, repeat or reminder. Keep the chevron on Remind me.

### Wallet to Dues

#### Paid and Scheduled in Wallet

- New Bills and Installments offer **Paid** and **Scheduled**. Paid uses the actual Paid on date and optional Due date described above. An early payment for January made in December belongs to December expenses only.
- Scheduled requires a due date. It creates an unpaid Dues item without a Wallet expense. A bill can repeat monthly. The installment count includes the first scheduled date. A future Wallet month defaults to Scheduled.
- Month rollover alone never posts these schedules. After dues reserves unpaid occurrences through the spending period, including arrears. A payday period can cross into next month. Available balance and expense totals change only on payment.
- Marking paid links an existing expense or posts one new expense. Undo restores the unpaid occurrence and preserves any pre-existing expense. Undo on a newly created schedule removes the schedule alone.

#### Approved monthly focus and timing nudges

**Paid-state refinement approved by the architect.** Replace “Reminders for this payment have stopped.” with **“Paid for this month”**, keeping the green checkmark and subtle green background for recurring monthly payments. Continue stopping reminders automatically for that occurrence. Do not imply future months are paid. One-time payments keep their Paid status without the monthly banner.

**Wallet overview refinement.** Remove the green “Recorded once. [Name] is paid in Dues.” banner beneath the Savings and Expenses cards for both Bills and Installments. Keep the expense in Wallet history and the linked Paid status in Dues. The “Paid for this month” nudge belongs in recurring payment details, not this Wallet overview position.

**Paid details spacing correction.** The walkthrough's compact hero inherited a fixed 45 px height, which let the amount and status overlap the date rows. Use an automatically sized vertical header containing icon, label, amount and Paid badge. Give it 24 dp bottom padding before Paid on, then distinct date and expense rows with at least 54 dp height and content-driven growth. Maintain 12 dp gaps between the main card, Next due and the monthly confirmation. Verify Bills and Installments with large text and long values in both themes.

The architect approved this addition to the Wallet and Dues integration. **Implement after Development finishes its ongoing task**, together with the queued Due date picker follow-up. This section supersedes earlier recurring-payment screen examples with installment counters or overall progress cards.

Open the [approved monthly focus and red nudge walkthrough](design/wallet-dues-monthly-nudges.html). Pairs 01–03 show unpaid Bills and Installments. Pairs 04–06 show Wallet payment entry. The sample assumes today and Paid on are December 28, 2026. Derive real values from local calendar dates.

- Focus recurring payment views on the current month's amount, due date, repeat and payment status. Remove “0 of 12 paid”, “1 of 12”, the overall progress bar and total remaining balance card from these views in Wallet and Dues. Use “Monthly payment” or “Every month” where relevant. Retain stored installment counts, history, completion and duplicate prevention logic.
- In unpaid Dues details, use an amber inline nudge for **Due today**. From the first day after the due date, use a red tinted background with red icon and text. Show **Overdue · 1 day** with “This payment was due yesterday.” and **Overdue · 5 days** with “This payment was due 5 days ago.” Calculate the actual day count, including values beyond five. Both states use the same red treatment from day one.
- In Wallet, place the inline nudge directly below Due date. Compare **Paid on** with the due date. Use amber “Paid on the due date.” for the same date and red “Paid 1 day after the due date.” or “Paid 5 days after the due date.” for later payment dates. Use the actual day count and correct singular or plural. A previously paid item must not be described as still unpaid or overdue.
- Logging an on-time payment a day later must not make it late. Compare the selected actual payment date, not the date the entry is logged. Unpaid status compares the due date with today. Compute calendar-day differences across month and year boundaries without elapsed-hour or daylight-saving errors.
- Keep these nudges inline, readable in light and dark themes, and understandable through text and icons as well as color. Do not add a blocking popup, extra confirmation or automatic balance change. Preserve the optional Due date row without its chevron and its approved calendar picker.
- Verify due today, one day late, five days late and larger day counts for Bills and Installments in both tabs and themes. Include a backdated on-time payment and a recurring payment with history. Confirm no overall payment counter or progress card appears in the monthly flow.

#### Approved Due date picker follow-up

The architect approved the calendar picker and requested implementation **after Development finishes its ongoing task**. Queue this follow-up without interrupting that task. See [integration walkthrough pair 02](design/wallet-dues-complete.html#2), “Select a due date”, with Bills and Installments side by side.

- Tapping the full Due date row opens a calendar sheet titled “Due date”. Keep the row free of a chevron.
- Provide previous and next month buttons, weekday headings, a visibly selected day, Cancel, Done and No due date. Use actual local dates in the app.
- Selecting a day updates the draft selection. Done returns to the expense sheet and displays the selected date. Reopening retains it. Cancel discards picker changes and retains the previously committed value.
- **No due date** is text only. It clears the optional value and returns to the expense sheet showing “Optional”. The Paid on value stays intact.
- Changing months must handle differing month lengths and year boundaries. Provide accessible labels for month navigation, dates and selection. Verify both themes.
- Date selection alone never marks a due paid, creates an expense, deducts a balance or schedules a reminder. Existing matching and confirmation rules apply when saving the expense.
- Verify selecting, reopening, changing, cancelling and clearing for both Bills and Installments before reporting completion.

1. Check for an existing payment before committing. Use the category, label, amount in centavos, actual date, optional due date, installment number and existing links. Consider early, late and cross-month payments. Suggest likely matches and let the user decide. Never silently merge by name or amount.
2. For a possible match, show “Is this the same payment?” with the scheduled item, amount and date. The yellow nudge explains the single expense and stopped reminders. **Save and mark paid** saves one expense and marks just that occurrence paid. **Save separately** confirms the separate expense and leaves the scheduled item unpaid with its reminders. Cancel preserves the draft without changes.
3. With no match, save once and show a standalone paid item in Dues. Use the supplied due date when present, otherwise the payment date. Show the actual Paid on date. No extra confirmation, automatic recurrence, invented installment count or automatic reminder. Use the opt-in monthly controls during entry. Schedule future payments only. The recorded payment must never be generated again.

### Dues to Wallet

1. A new schedule is visible in Dues. Leave Wallet balances, expense history and Insights unchanged. In details show the subtle yellow **Not yet in Wallet** nudge, “Mark this as paid to record one Wallet expense.” and **Use existing payment**. Keep **Mark as paid** as the main action. No additional pending expense list in Wallet.
2. Recheck before creating an expense. If a candidate exists, show **Possible Wallet match**, the identifying details and **Review match** or **Choose another**. Offer eligible unlinked expenses only. Show both labels when different. Flag amount differences and keep the payment open for review. Never treat a short payment as full automatically.
3. **Use this payment** uses the original expense, amount and paid date. Show the unchanged balance. When no candidate applies, confirm a new expense with amount, paid date, balance before and after, and “Already recorded in Wallet?” as a secondary action. Only confirmation creates the expense. This records money already paid and never transfers funds.
4. Show green success feedback, Paid in Dues, one Wallet row, and navigation between the expense and the specific payment. Stop reminders only for that occurrence. Preserve the next repeat and other grouped reminders. Update installment accounting and history once internally while retaining the approved monthly screen focus. Stop the schedule at completion.

### Duplicate prevention and corrections

- Show **Already paid** with the paid date, “No new deduction” and **View expense** on a repeated entry. Allow a genuinely distinct expense through an explicit second confirmation with the resulting balance. It cannot advance the same installment twice.
- Edit the existing linked payment in place. Keep the scheduled date separate. Recalculate affected monthly balances and Insights. For an expense originating in Wallet, **Change payment** lets the user reopen the due while retaining the expense and balance. For one created by Dues, **Undo payment** reopens the due, removes its generated expense and restores the balance. Confirm consequences first. Reverse progress once and reinstate only eligible reminders.
- Preserve legacy Wallet expenses, recurring bills and previously paid Dues data. Check existing recurring entries before adding anything. Do not backfill expenses solely from historic paid flags. A linked schedule must never also auto-post through the older recurring expense path or send duplicate alerts. Preserve unrelated recurring behavior.
- Implementation checks include persistent expense and occurrence IDs, payment origin, one-to-one links, atomic writes and retry protection. Recheck links on save, including double taps and stale views. On failure leave both tabs unchanged, show a retry and check again. Preserve links and origin across restart and backup/restore.

### Integration acceptance checks

- Run all 66 integration pairs in both themes. Verify the no-chevron field with and without a date, screen reader labels, large text, smaller phones, matched and unmatched cases, reminder dismissal and explicit setup. Verify Medicine in selected and unselected states across the app.
- From ₱14,800, scheduling either item changes nothing. Internet at ₱1,699 leaves ₱13,101. A first ₱2,500 installment alone leaves ₱12,300. Track its first paid occurrence and remaining amount internally. Paying both leaves ₱10,601. Relinking or retrying the same payment never reduces any balance again. Recurring monthly views omit the overall counts and progress.
- Test matching across month boundaries, two similar expenses, an amount mismatch, a legacy recurring entry, restored history, correction, undo, unlink, repeated taps, interrupted saves, final installment and grouped notifications. Confirm Wallet, Dues and Insights agree after reopening the app.

## Reminder behavior

- Support Off, 3 days before, 1 day before and On the due date. Allow multiple global selections. Use the approved single row “Remind me” with “3 days and 1 day before” and a chevron when both are selected. Show the actual selection otherwise. Keep individual overrides separate from the global default.
- Use offline local notifications around 8:00 AM. Preserve existing permission choices. Handle denial with a route to phone settings. Stop pending reminders for paid occurrences and completed plans. Do not cancel other unpaid items in a group.
- Group reminders for the same due date. If a payment is recorded, recalculate the remaining count and total. Use the single-item format when only one remains.

## Approved notification UI

Use [walkthrough pair 12](design/dues.html#notifications) for the current design. It supersedes the earlier expanded list and calendar badge. The deadline is the bold title. The only supporting line identifies the payment or summarizes the group. Leave the itemized list, installment progress and payment controls in Dues.

| Timing | Title |
|---|---|
| Three days before | Due in 3 days |
| One day before | Due tomorrow |
| On the due date | Due today |

| Example | Standard summary | App lock on or amounts hidden |
|---|---|---|
| Bill | Internet bill · ₱1,699 | 1 payment · Tap to review |
| Installment | Phone installment · ₱2,500 | 1 payment · Tap to review |
| Same due date | 2 payments · ₱4,199 total | 2 payments · Tap to review |

- Use actual counts, labels and amounts. Keep the deadline visible in privacy mode and omit names and amounts from all notification surfaces. Respect the phone’s lock screen restrictions. Tapping opens the item or the selected date in Dues, with authentication first when enabled.
- Use the transparent [dark wallet](design/app-icon/foreground.svg) on light surfaces and [white wallet](design/app-icon/foreground-dark.svg) on dark surfaces. Preserve green and yellow accents and identical placement. No background tile or colored disc behind the artwork.
- The approved reference uses a 43 × 43 artwork box, an 18 px bold deadline and a 15 px summary. Android controls the native template and timestamp. Retain the [monochrome small icon](design/app-icon/notification.png) for the status bar. Use the full-color artwork where supported and check actual placement on a device.
- Verify all three deadlines, single and grouped summaries, privacy and both themes. Confirm that expanding a private reminder never exposes hidden details.

## Verification

Exercise both themes and all 14 pairs, including smaller displays, six-row months, long names, large amounts, multiple dues, month-end recurrence, reminders crossing month and year boundaries, permission denial, privacy, payment undo and final installment completion. Verify existing Wallet bills and restored data remain intact. Follow AGENTS.md for the Expo version, lint and type checks. Report device checks separately from prototype checks.
