# Savely · Product and development handover

**Updated December 31, 2026 · v0.1.2 · Android Build 30 · Ready for phone testing**

Savely is an offline, single-user peso budget tracker. The architect approves design changes. This file consolidates current decisions. Earlier start, hold and build requests describe past milestones. Commit, push or publish only when requested.

## Status

[Build 30 test APK](../apk%20releases/Savely-v0.1.2-build30.apk) · 36,651,364 bytes · version code 30 · built December 30, 2026.

**Before upgrading from Build 29**, save a Savely backup outside the app. Install over the existing app and verify the migrated schedules and payment history before continuing normal use. Development reports signing compatibility with Build 29 and blocked INTERNET permission. Physical-phone acceptance is still open.

APK SHA-256 · 6009CF47FE39A4FCC6268FCE0FB38AD0D1857C4755D3D42B95A67FD2EBA2883E

| Milestone | Delivered scope |
|---|---|
| 0.1 and 0.1.1 | Onboarding, local ledger, goals, reporting, Settings, recurring bills, backup reminders, app lock and CSV |
| 0.1.2 foundation | Receipt scanning, target dates, PIN, grouped Settings, widgets, Wallet redesign, Goal progress and updated Insights |
| Through Build 26 | Dues calendar, installments, reminders, monthly scheduling, payment matching and corrections |
| Build 27 | Payday, Undo, daily guidance, funds after dues, purchase preview and smart suggestions |
| Build 28 | Tappable Wallet cards, analytics, revised payday summary, expense pills and chart privacy. Retains all six priorities. |
| Build 29 | Schedule in Dues or record a payment, paid and due dates in Recent Expenses, early payments and unpaid rollover |
| **Build 30** | Partial and multi-month payments, allocation review, savings suggestions and safety buffer, shortfall warnings, live previews, transaction recognition, migration, duplicate checks and Undo |

**Verification on December 31.** Confirmed the local APK, its size and checksum, and version 0.1.2 / 30 in app.json. Reran all 197 automated tests with no failures or skips, TypeScript and ESLint with the isolated Expo configuration. Development reported successful Android emulator checks. See section 15 for device acceptance.

### Current references

| Area | Specification | Walkthrough |
|---|---|---|
| Build 30 allocation and guidance | [Savings and previews](#savings-guidance-and-previews) · [Payment allocation](#payment-allocation) | [Device checks](#15-verification-and-phone-testing) |
| Scheduling and transaction dates | [Recent Expenses](HANDOVER-RECENT-EXPENSES.md) | [9 pairs](design/recent-expenses.html) |
| Wallet and analytics | [Build 28 refinements](HANDOVER-WALLET-ANALYTICS.md) | [16 pairs](design/wallet-analytics.html) |
| Planning and Undo | [Six priorities](HANDOVER-WALLET-PRIORITIES.md) | [26 pairs](design/wallet-priorities.html) |
| Wallet and Dues | [Payment rules](HANDOVER-DUES.md#wallet-and-dues-integration) | [66 pairs](design/wallet-dues-complete.html) |
| Calendar and notifications | [Dues](HANDOVER-DUES.md) | [14 pairs](design/dues.html) |

Build 30 rules in sections 2, 5 and 6 supersede older one-payment-per-month assumptions. Use Build 29 for scheduling and payment dates and Build 28 for unchanged Wallet visuals. The Dues handoff covers the calendar, reminders and corrections. Section 8 covers Insights. Mockup dates and amounts are examples.

### Wallet baseline

Use this baseline for Wallet. Section 5 covers the distinction between posted activity and future ledger entries.

- Breakdown shows green Savings with a leading plus sign (+₱1,000.00) and red Expenses with a minus (−₱1,600.00). The plus is visual only. Savings still reduces Available balance. Do not add a sign to the Savings summary card. Mask all signs and amounts when hidden.
- The front and Breakdown both show “Carried over”. Color both label and value green for positive (+₱7,400.00), red for negative (−₱2,400.00), neutral gray for zero (+₱0.00). Omit the entire row and collapse its space when no earlier entries exist. Carryover stays automatic.
- Breakdown ends with the balance. Remove Move to goal / Move Extra entirely per section 7.
- Keep the prominent Add pill, quiet Back up action and full-opacity summary labels. Unpaid plans stay in Dues until a payment is recorded.
- With ₱10,000 budget, ₱1,000 Savings and ₱1,600 Expenses, verify the three carryovers above give ₱14,800, ₱5,000 and ₱7,400 respectively.

## Contents

1. Fixed requirements
2. Data
3. Look
4. Tab bar, launch and onboarding
5. Wallet, payday and analytics
6. Entries, Dues, payments and receipt scanning
7. Goal
8. Insights
9. Settings
10. App lock
11. Sheets and questions
12. Home screen widgets
13. Technical rules
14. Open points
15. Verification and phone testing
16. Pictures and mockups

## 1. Fixed requirements

- Native mobile app, Android first. iOS may follow.
- Core features work offline without an account or login. Keep Android release internet access blocked. Section 13 covers bundled receipt recognition.
- Data stays after the app is closed or terminated.
- Currency is the Philippine peso only.
- Feels like an iOS app (Apple Human Interface Guidelines), but uses no Apple fonts or symbols: they are not licensed for Android.
- Shared text defaults to fixed sizing. Preserve explicit font scaling and component-specific limits where enabled. Test both standard and enlarged text on narrow phones.
- The name is **Savely** (Save + Wisely). It was “SaveIt” before.

- `android.permission.INTERNET` stays blocked in release builds (see “Technical rules”).

## 2. Data

Store amounts as whole centavos (integers). Store dates as calendar dates (`2026-12-22`), without a time or time zone.

| Record | Fields |
|---|---|
| Entry | Type, amount in centavos, label, date, expense icon and applicable goal or payment reference |
| Dues | Bill or installment plan, occurrences, scheduled dates, reminders and payment state |
| Payment | One actual Wallet expense per payment. The paid date determines its ledger month. Retain the origin and existing single-payment links. |
| Allocation | Each share associates a Wallet entry, a plan, an occurrence month and centavos. A single expense can cover multiple months of one plan, and a month can receive multiple payments. |
| Payday | Optional schedule or month-end planning, setup and visibility preferences |
| Goal | Name, optional icon, target amount, planned contribution, period, optional target date and savings history |
| Goal saving | Amount and date. Only historical transfers can have a linked Wallet entry. |
| Settings | Appearance, onboarding, backup reminders, lock method, visibility, savings safety buffer and notification preferences |

- Keep the order in which entries were added. Lists sort by date, newest first; on the same date, the last one added comes first.
- Maximum 5 goals.
- Goal savings are separate from Wallet and never change a Wallet or Insights amount, except for historical transfers recorded in earlier versions.
- The backup reader accepts formats 1–8. Backups with payment allocations use format 8. A file without allocations may still use an earlier format. Verify restored shares, due balances and expense references. CSV transfers ledger data only.
- On upgrade or old-backup restore, preserve posted transactions. Convert active legacy auto-post rules into unpaid schedules starting at the next unfilled month. Reuse an equivalent schedule when present and retire the old rule. Reopening the app must never create another schedule or charge.

### Wallet amounts for the chosen month

| Amount | How it is calculated |
|---|---|
| Monthly budget | Sum of the month’s budget entries |
| Savings | Sum of the month’s savings entries |
| Expenses | Sum of the month’s Wallet expenses. Count a payment once, regardless of how many months it covers. |
| Carried over | The closing balance of the previous month. Apply the same calculation to each earlier month in order. |
| Available balance | Add the budget to the carryover, then deduct expenses. If the result is positive, deduct savings down to ₱0. Only expense shortfalls cause or increase “Overspent”. Keep the full savings amount on record. |

The balance uses all ledger entries dated in the selected month, including future entries. Wallet activity cards and analytics count expenses and savings through today. An unpaid Dues schedule is separate from the ledger. Only its outstanding amount within the planning window affects After dues.

Calculate from the entries each time, so that fixing an old entry corrects every later month. Spending more than the budget is allowed and never blocked. Check with the sample data, December 2026: ₱10,000 + ₱7,400 − ₱1,000 − ₱1,600 = ₱14,800.

### Goal amounts

- Saved = sum of the goal's savings. Left = price − saved, never below ₱0.
- Percent = saved ÷ price, rounded **down**, at most 100%.
- Time left = left ÷ planned amount, rounded **up** to whole periods, counted from today. Shown as "16 weeks · Apr 2027". Leave out the month when the end is in the year 2100 or later.

### Writing amounts and dates

- Use compact amounts such as `₱17,400` or `₱99.50` unless a surface specifies fixed decimals.
- Negative: `−₱1,600`, with a real minus sign (−) before the peso sign.
- Month: "December 2026". Day heading in lists: "Tuesday, December 22". Goal saving: "December 22, 2026". Last backup: "Dec 22, 2026".
- Use two decimals for Wallet balances, summary cards and entry lists. Compact charts and breakdowns can omit whole-peso decimals.

## 3. Look

Layout dimensions are in dp. Text sizes are base values before any scaling enabled by the component. The 390 × 844 mockup is a reference size. Adapt cards to the available width.

### Colors

| Use | Light | Dark |
|---|---|---|
| Screen background, sheet background | `#f2f2f7` | screen `#1c1c1e`, sheet `#2c2c2e` |
| Cards | `#ffffff` | `#2c2c2e` |
| Cards on a sheet | `#ffffff` | `#3a3a3c` |
| Text, black pill buttons | `#1c1c1e` | `#ffffff` |
| Text on pill buttons | `#ffffff` | `#1c1c1e` |
| Label text | `#636366` | `#b4b4b8` |
| Gray ₱0 and hints in fields | `#6e6e73` | `#a5a5ab` |
| Savings (text, bars) | `#2ea66c` | `#2ea66c` |
| Expenses text | `#c0362c` | `#ff8a80` |
| Wallet card “Savings” | `#1e8656` | `#218559` |
| Wallet card “Expenses” | `#d83c31` | `#c4483f` |
| Amounts in “Recent Expenses” | `#d33a2f` | `#ff6b60` |
| Green text on Goal | `#1c7a4e` | `#55cb92` |
| Red (overspent, delete) | `#c0362c` | `#ff8a80` |
| Empty bar, switch background | `#e3e3e9` | `#787880` at 36% |
| Chosen side of a switch | `#ffffff` | `#6c6c70` |
| Lines | `#e5e5ea` | `#787880` at 36% |
| Tab bar (on Android 11 and older: 95%, no blur) | `#ffffff` at 78%, blurred | `#2c2c2e` at 85%, blurred |
| Tab bar labels, not chosen | `#55555a` | `#b4b4b8` |
| Chosen tab, tapped week | black at 6% | white at 14% |
| Gray (disabled) Save button | `#d1d1d6`, text `#55555a` | `#48484a`, text `#b4b4b8` |
| Question buttons | `#ececf0` | `#3a3a3c` |
| Disabled icons and rows | `#aeaeb2` | `#7c7c80` |

Use green for savings and positive status, red for expenses, overdue amounts and destructive actions, and amber for attention. Pair color with a label or symbol. Keep dividers subtle.


### Text

Font: **Inter** (400, 500, 600, 700), with equal-width digits (`tnum`). Bundle the font in the app.

| Use | Size / line | Weight |
|---|---|---|
| Wallet entry amount | 56 / 60 (expense 48 / 60) | 700 |
| Available Balance | 44 / 54, smaller decimals | 700 |
| Onboarding title | 32 / 38 | 700 |
| Goals heading | 28 / 34 | 700 |
| Number pad | 28 | 500 |
| Card amounts | 22 / 28 | 700 |
| Month wheel | 22 in rows of 36 | 400 |
| Month name, tab titles | 20 / 25 | 600 |
| Body, rows, buttons | 17 / 22 | 400, buttons 600 |
| Card labels, switches, day headings | 15 / 20 | 400, switches 500, headings 600 |
| Notes in Settings | 13 / 18 | 400 |
| Graph dates | 12 | 400 |
| Graph amounts, tab bar labels | 11 | 400, tab labels 500, chosen 600 |

A long amount shrinks to fit its card. It is never cut off and never ends in "…".

On active goal cards, use secondary text at 15/20 for Target and 23/29 for Saved and Left. Completed cards use 26/32 for the saved amount.

### Shapes and spacing

- Screen side margin 16, gap between cards 12, card padding 16, card corners 20.
- Standard pills are 44 high. Wallet Add is 40 high with expanded touch bounds. View on a completed goal is 34 high within the tappable card.
- Sheet header (changed 2026-12-26): “Save”, “Create” and other actions are plain bold text like “Cancel”, gray when disabled, not pills. A long title is cut with “…” and never narrows the buttons.
- Touch areas are at least 44 × 44, also for small icons like the eye.
- Tab bar: floating, 64 high, 16 from the sides and 24 from the bottom, fully round, soft shadow.
- Goal progress tracks are 12 high with radius 8. The Wallet balance card has no progress bar.


### Icons and pictures

- `design/icons/`: the architect's icons, cut to one color so the app can tint them. Originals are in `assets/icon/`.
- Names that are easy to mix up: `eye-open` shows while amounts are visible, `eye-crossed` while they are hidden. `backspace` is for the number pad, `delete` is the trash can.
- From Material Symbols Rounded: `chevron_left`, `chevron_right`, `expand_more`, `check_circle`, `contrast`, `upload_file`, `restore_page`, `settings`.
- `design/onboarding/`: the three pictures with a transparent background. Use these, **not** the files in `assets/icon/onboarding/`: the original wallet has a black background and the original phone has different colors.
- Insights tab: `assets/icon/insights icon.svg`. PIN: `assets/icon/pin icon.svg`.
- Use the expense icon set in section 6, including Installments and the Medicine exception. Use the dedicated Dues calendar icon for the tab.

### App icon

A wallet that is also an S, with a yellow lock and the savings and expenses bar on top. Files in `design/app-icon/`:

| File | Use |
|---|---|
| `foreground.svg` | Front layer of the Android adaptive icon. 108 × 108, transparent, and inside the 66 circle that Android never cuts off |
| Background layer | Plain color `#f2f2f7`, no file |
| `monochrome.svg` | Themed icon in one color. The slots are real holes |
| `foreground-dark.svg` | White wallet, only for a dark launch screen. The app icon itself stays the same in dark mode |
| `icon.svg` | Both layers together |
| `play-store-512.png` | Google Play, 512 × 512. Google rounds the corners itself |

The PNG files next to the layers are 432 × 432, in case the tech stack cannot use SVG.

### Motion

These are design targets. Preserve native Android back handling, accessibility settings and the transitions supported by each screen.

| What | How |
|---|---|
| Sheets open and close | 0.35 s, `cubic-bezier(.32,.72,0,1)` |
| Screens slide in from the right | 0.3 s, same curve (onboarding pages 0.4 s); the screen behind moves 25% to the left |
| Going back | Close the topmost layer first. Use the platform back gesture or the visible back control. |
| Touch | What is tapped dims to 50% at once. Number pad keys get a gray background |
| Haptics | A small tick for each row of the month wheel, a new tab and a switch. A confirming tap after saving or deleting |
| Rolling numbers | Each digit slides from old to new, 0.4 s, `cubic-bezier(.2,.8,.2,1)`. An amount never rolls up from zero when a screen first appears |
| Bars and graph | 0.4 s |
| Card flip | 0.4 s around the vertical axis |

Rolling numbers are used for Available balance and a goal’s Saved and Left. When the phone is set to remove animations, show the end state at once.


## 4. Tab bar, launch and onboarding

### Tab bar

**Wallet → Goal → Dues → Insights → Settings.** Wallet is the default tab for a normal launch. Keep Dues in the bottom bar. The upper-right Wallet shortcut was exploratory. Return from details to the originating month.

### Launch screen

- Shows only while the app loads. Do not make the user wait for it.
- The mark alone in the center, no text: `foreground.svg` on `#f2f2f7` in light mode, `foreground-dark.svg` on `#1c1c1e` in dark mode. It fits Android's own launch screen as it is: the file is shown 288 wide, and the mark stays inside the 192 circle.
- Show onboarding on first use. Wallet is the default destination. Respect App lock and the destination requested by a widget or notification.

### Onboarding (first open only)

- Three pages with a picture and a title: "See where your money goes", "Save for what you want", "Private and offline".
- One thin bar at the top fills by a third per page: black in light mode, white in dark mode.
- One black "Get started" button on all three pages. It goes to the next page; on the third it opens Wallet at ₱0.
- Swiping works both ways. No back button, no Skip, no text under the titles, no budget question.

## 5. Wallet, payday and analytics

Use the [Build 28 walkthrough](design/wallet-analytics.html) for the overview, card destinations and privacy states.

### Month bar and backup card

**Month bar:** arrows go one month back or forward. Tapping the month name opens the month wheel. Range: January 2000 to December 2100. Future months are allowed. Wallet and Insights share the chosen month. The app starts on the current month.

The backup card sits below the month bar (see “Backup reminder”).

### Balance card

- Use “Available Balance” with the eye and Breakdown controls.
- Render the section 2 balance at 44/54 with smaller decimals. Recalculate after ledger changes. Show a visible negative amount in red with a minus sign.
- Keep the prominent Add pill. Show Carried over only when an earlier entry exists. Use the signed amount and matching label color from the Wallet baseline. Collapse the row entirely for the first month.
- Breakdown has no transfer action. See “Goal savings and Wallet”.
- The entry sheet keeps the label “Monthly budget” (not “Budget”).

**Visibility.** Persist the Wallet eye setting locally. Mask amounts and spoken values on Wallet summaries, lists, analytics and widgets. Use the existing eye assets with accessible action labels. Section 8 describes Insights privacy. Goal has a separate visibility control.


### Flipped card

- Show Monthly budget, applicable Carried over, posted Savings (+) and Expenses (−). If the month contains future savings or expenses already in the ledger, show their combined deduction as **Future entries**. End with Available Balance or Overspent. Exclude unpaid Dues schedules.

### Below the card

- Savings and Expenses are full-card buttons with chevrons and full-opacity labels. Show This month or the selected month. Use green for savings and red for spending. Keep two decimal places.
- **Recent Expenses** shows up to three posted expenses and See all. Use separate rounded pills at least 68 dp high with 6 dp gaps and no internal dividers. Keep the icon, label, date and signed amount. Allow editing when amounts are visible.
- Recent Expenses and spending totals include posted expenses only. Unpaid schedules stay in Dues across month changes. Use **Schedule in Dues** for future obligations and **Record a payment** for money already spent. Show the payment month when it differs from the due month.
- Keep ordinary dates short. Legacy future bill entries in See all can display “Due Dec 28”. Linked payments show “Paid Jan 15” or “Paid Dec 29 · Due Jan 15”. For one payment covering multiple occurrences, show a single row such as “Paid Feb 5 · 2 months”. Count that expense once in analytics.

### Payday and spending guidance

- Offer setup once. Support weekly, every two weeks, twice monthly, monthly and custom dates. Clamp missing dates to month-end. No fixed payday offers month-end planning. Skip hides the forecast. Configure later under Settings → Payday. A payday prompts review without crediting income or resetting the budget.
- Center **Monthly spending** and **After dues** in equal columns with a muted divider. Monthly spending matches posted expenses. After dues subtracts overdue and upcoming unpaid occurrences within the planning window once. Show Shortfall when negative.
- Keep the daily estimate in the breakdown. Divide the nonnegative remainder by local calendar days from today through the day before payday or through month-end inclusive. Round down in centavos. Handle payday without division by zero. ₱14,800 less ₱4,199 leaves ₱10,601, or ₱1,514.42 per day for seven days. Paying a reserved due changes the balance and unpaid total together.
- **Can I afford it?** previews the remaining amount or shortfall using decimal input. “Try any amount. Your balance stays the same.” Never record a preview. Suggest recent local expenses with review, editing and manual entry available.
- Offer **Undo** above navigation for saving schedules, hiding the estimate, adding or deleting an individual expense and marking payments paid. Start at five seconds and accommodate accessibility settings. Restore prior state and applicable reminders. Preserve preexisting Wallet payments. Confirm irreversible operations separately.

### Savings guidance and previews

- Savely suggests and the user confirms. Recognize likely transaction types and icons from schedules, previous labels and common bill names. Never silently change the category or create a payment.
- Show a month-specific Before → After preview for applicable changes. Include Available and, when planning is active, Unpaid dues and After dues. Hide monetary previews when amounts are private. Cancelling leaves transactions unchanged.
- Suggested savings uses the active planning horizon or month-end as a fallback. Require a positive planning window, at least 14 days of history and eligible expenses on at least three distinct days. Use up to 30 completed days and exclude reserved payments from daily living costs. Keep manual entry available when estimates are unavailable.
- Subtract unpaid dues, projected living costs and the user’s saved safety buffer. Cap the suggestion at available funds and floor it at zero. Selecting a suggestion fills the amount for review.
- A savings shortfall is the part of recorded savings that exceeds funds left after expenses and carryover. Preserve the full savings record. Show the gap separately from expense overspending and a projected dues shortfall.
- Implementation references include [planning](../src/domain/planning.ts) and [Wallet previews](../src/features/wallet/preview.tsx).

### Expenses and Savings analytics

- Open from the matching Wallet card. Keep Wallet selected. This month, Last month and This year follow the originating month. Show dates, total and smaller centavos. Compare equivalent elapsed dates only from month two with a valid baseline.
- Use solid red or green weekly bars for months and quarterly bars for the year. No gradients, hatching or underlines. Bold the selected range. Tap to filter the breakdown, tap again or use Full period to reset. Show category or goal shares, Other savings for unassigned entries and drill-down lists. Only posted ledger entries count.
- Use a yellow nudge with the leading label and share emphasized. Examples include “**Bills** make up **75%** of your spending.” and “**Emergency fund** accounts for **60%** of your savings.” Omit on empty or filtered intervals.
- **Hidden mode** masks money and removes plotted bars and their values. Preserve the chart container, height, title, dates, percentages, comparison and nudge. Center “Chart hidden” and the text action “Show chart and amounts” inside the plot. Either that action or the eye restores the same period and selection. No extra eye illustration or separate hidden card.

### Month wheel

- Bottom sheet with Cancel, "Month" and Done, and two iOS wheels: month and year. The months repeat without an end; the years run from 2000 to 2100.
- "This month" below it turns the wheels to the current month. Nothing changes until Done.

### Entry lists (See all)

- Recent Expenses opens Expenses. Support a Savings starting view as well. The switch offers Expenses, Savings and Monthly budget. Update the title and total with the selection.
- Group entries by day, newest first. Mark future expense and saving groups **Scheduled** and exclude them from posted totals. Budget totals include the entire month. An unpaid Dues plan has no entry here.
- Use transaction pills for expenses. The eye masks amounts and disables row editing while hidden. Tap a visible entry to edit it.
- Empty: "No expenses yet", "No savings yet", "No monthly budget yet". Leave out "yet" for past months.
- Amounts on this screen have two decimals.
- Use the payment date and coverage labels described under Recent Expenses for linked transactions.

## 6. Entries, Dues, payments and receipt scanning

### New entry sheet

- Open **New entry** from Wallet Add. Start on Expense. Keep separate drafts for Expense, Savings and Monthly budget. Submit only the selected type.
- When suggestions appear, let the user review one or enter details manually. Show the relevant actions on the review screen.
- Use Label for expenses and From for budget entries. Savings has no editable label. Preserve existing imported or historical savings names.
- Start the entry date on today for the current or a future month and on the first day for a past month. Paid on cannot be later than today.
- For a new bill or installment in a future month, default to **Schedule in Dues**. Schedule creates an unpaid plan. **Record a payment** uses Review when a due date is supplied and Record otherwise. Check possible matches before posting.
- Other entries and edits use Save. Require a positive amount and valid dates. Keep the amount editable when the number pad collapses for scheduling.

**Number pad:** 1 to 9, point, 0, backspace. At most 7 digits before the point and 2 after it.
- Other expenses can use **Schedule monthly in Dues**. Receipt scanning is available under the conditions below.

### Expense icons

- Offer Bills, Installments, Food, Transportation and Medicine. Use the project’s matched expense SVGs throughout. Keep the approved original Medicine artwork exception in the [icon specification](HANDOVER-DUES.md#wallet-entry-and-icons).
- A new expense opens with Bills chosen. A tap on another icon changes it; a tap on the chosen icon clears it. Editing an entry shows its own icon, or none.
- The chosen name shows as the “Label” placeholder. When nothing is typed, it is saved as the label.
- Keep the amount and number pad compact enough for the icon and schedule controls.
- Preserve the icon in history and analytics. Keep existing classifications intact.

**(detail)**

- The icon is stored with the entry and is part of the backup. Every month of a bill gets it. CSV files stay as they are, so imported entries have no icon.



### Editing and deleting

- The same sheet, filled in, titled "Edit expense", "Edit saving" or "Edit budget entry". No type switch.
- Save stays gray until something valid has changed.
- The red Delete row opens a confirmation before any change. For an ordinary Wallet expense, **Delete** confirms and **Cancel** keeps the entry. After a successful deletion, show “Food deleted” with **Undo** for the window described in section 5. Use the actual entry label.
- For a legacy recurring bill, deleting only the selected month supports Undo. Deleting and stopping the series is permanent. For payments allocated across dues, use the payment reversal flow in section 6. See section 11 for the exact prompts.

### Dues calendar and payment rules

- Keep a monthly calendar, filters, selected-day list and formal empty state. Center the month between nearby chevrons across calendars and date pickers. A due scheduled directly in Dues stays unpaid and makes no Wallet deduction.
- Bills and Installments in Wallet use Paid on for the actual expense date and an optional Due date for the occurrence. Use a tappable row without a chevron. Cancel discards draft changes. Done accepts the selection. Text-only No due date clears it without changing Paid on.
- When recording a payment, **Every month** for bills and **Monthly installment** for installments start off. Enabling recurrence reveals Next due date and Remind me. Remaining months excludes the payment being recorded.
- When scheduling an unpaid installment, Remaining months includes the first scheduled due date. Accept 1–60 months by typing, stepper or preset. Preview the final date and keep it within December 2100. Stop after the last occurrence. Show monthly status without a cumulative counter.
- Mark as paid records one transaction or reuses a confirmed existing one. Dues follows the due month. Wallet and spending analytics follow the actual payment date, including early or late payments across months. Scheduling alone never creates an expense.
- Check likely matches across months before recording. Use Save and mark paid or Save separately in Wallet, and Use this payment or Record a new payment in Dues. Never silently merge. View payment and Edit payment → Change payment replace Link and Unlink. Reassigning between existing records leaves both intact. Undo respects the payment origin.
- Use amber for Due today and red from one day late onwards. Recurring paid details show “Paid for this month” with a green check. Keep the amount, badge and dates separated. Remove the Wallet confirmation banner. Refresh reminders for every affected occurrence. Keep outstanding balances eligible and stop reminders for each fully paid month.

### Payment allocation

1. In Dues, open an outstanding plan and choose **Pay part or multiple months** or **Pay part of this bill**. In Wallet, use **Record a payment** and **Allocate payment** for a matching plan.
2. Enter the total and actual Paid on date. Suggest oldest unpaid balances first, then current and future occurrences. **Choose months** lets the user adjust coverage. **Apply oldest first** restores the suggested order.
3. Show each share and remainder. Require every centavo to be allocated before confirmation. For excess money, select additional eligible months or reduce the amount. Offer **Use existing expense** for a valid match. Confirm a separate deduction explicitly.
4. **Confirm payment** records or reuses one Wallet expense and saves its allocations together. An occurrence remains partially paid until its outstanding amount reaches zero. Reserve only unpaid portions inside the planning window, including overdue balances. Recalculate grouped reminders without cancelling unrelated dues.
5. Edits and Undo must update the complete allocation, recalculate completion dates, outstanding balances and reminders, and preserve unrelated payments. A failed write must leave no orphaned shares or duplicate expenses.

**Worked example.** On February 5, January and February each have ₱1,000 unpaid. With ₱10,000 available and February month-end planning, After dues is ₱8,000.

| Payment scenario | January left | February left | Available | After dues |
|---|---:|---:|---:|---:|
| Before payment | ₱1,000 | ₱1,000 | ₱10,000 | ₱8,000 |
| One ₱1,500 payment | ₱0 | ₱500 | ₱8,500 | ₱8,000 |
| Then pay the remaining ₱500 | ₱0 | ₱0 | ₱8,000 | ₱8,000 |

One ₱2,000 payment from the starting state reaches the same final balances with one February transaction. March stays scheduled in both cases. See [allocation logic](../src/domain/allocation.ts), [payment review](../src/features/dues/allocation-sheet.tsx) and [regression tests](../src/data/allocation.test.ts).
- See [monthly scheduling](design/wallet-dues-every-month.html) and [corrections](design/wallet-dues-corrections.html) for detailed flows.

### Receipt scan

**The button**

- "Scan receipt" (`photo_camera` icon), a pill in the entry sheet between the amount and the fields.
- Show Scan receipt on the manual new expense form while the amount is empty. Hide it during suggestions, review, monthly scheduling and unpaid setup, and when editing an existing entry.

**The steps**

1. The first time, Android asks for the camera. Android draws that window itself.
2. Savely's camera screen: a white frame, "Fit the total inside the frame", a shutter button and Cancel. At the bottom: "Read on your phone, without internet. The photo is deleted right after." This screen is always dark.
3. After the photo: "Reading the amount…" in place of the shutter button.
4. "Check the amount": the photo with the number marked in yellow, the amount in large digits, and the other numbers found as pills below "Not right? Pick another number." The main button is "Use ₱845.50". "Retake" is at the top left.
5. Back in the entry sheet with the amount filled in. **Only the amount is filled in.** The user types the label, checks the date and saves as usual. Nothing is saved before that.

| When | Text | Buttons |
|---|---|---|
| No amount found | No amount found. Lay the receipt flat, in good light, with the total in the frame. | Try again, Type the amount |
| Camera not allowed | Savely can’t use the camera. Allow the camera in the settings of your phone, or type the amount. | Open phone settings, Type the amount |

"Type the amount" and Cancel go back to the entry sheet, with everything already typed still there.

**Which number (detail)**

- Take the amount on the line with "Total", "Grand total", "Amount due" or "Total due", or on the line right after it. Skip "Subtotal", "Cash", "Change", "VAT" and "Discount".
- Without such a line, take the largest number with two decimals.
- Show at most three pills, the chosen number first. With only one number found, hide the pills and the line above them.
- Leave out numbers outside the limits of the app: more than ₱0, at most ₱9,999,999.99. Leave out dates, phone numbers and TINs.

**The photo (detail)**

- Keep it only in the app's cache. Delete it after "Use", "Retake" and Cancel, and delete leftovers when the app starts.
- Never write it to the gallery or into the backup.
- App lock counts as usual while the camera is open. The camera is a screen of Savely, not another app.

## 7. Goal

### Goal tab

- The Goal tab opens **Goals**. Show the count, Saved in active goals and a separate Completed group. The eye on this screen controls goal amounts independently of Wallet.
- With no goals, show “No goals yet”, “What are you saving for?” and **+ New goal**. Show the header add control for one to four goals. Hide it at five, including completed goals.

### Active and completed cards

- Active cards show the name, Target, percentage, progress bar, Saved and Left. Keep the saving plan and timing below. **+ Add** records savings for that goal.
- Completed cards show **Goal reached**, saved amount against target and a View affordance on the list. Show “₱500 more than your goal” only when the target is exceeded and amounts are visible.
- Hide the progress bar, Left, plan and Add on completed cards. Restore the active layout if a correction brings savings below target. Mask spoken amounts when hidden.

### One goal

- Tap a card to open the goal. Show the goal name, back and edit controls. The detail card starts with Target amount for active goals or Saved for completed goals.
- Group **Savings history** by month with a subtotal and dated entries. Use “No savings yet” for an empty history.
- **+ Add** opens the saving sheet with amount, number pad and date through today.

### New goal and Edit goal

- Choose a goal icon and enter Name, Target amount and the planned contribution under I will save. Tapping an amount directs input from the number pad to that field.
- Switch: Per day, Per week (chosen first), Per month.
- As soon as both amounts are filled in, it shows the time left, for example "16 weeks · Apr 2027". When editing, this counts what is already saved.
- Enable Create or Save for a nonempty name, positive target and valid contribution or date-based plan. An edit also requires a change.

### Target date

**The goal sheet**

- **Reach it by a date** starts off for a new goal. When editing, preserve the saved target date and mode.
- Off: nothing changes. The user types what to save, and Savely tells how long it takes.
- On: "I will save" is replaced by "Target date", and Savely calculates what to save: "Save ₱445 per week". The per day, week or month choice stays and changes the result.
- A date that is today or earlier: "Pick a date after today" in red, and Save is gray.

**The goal card**

- Show the contribution per period above the target date or estimated time left.
- When the target date arrives and money is still missing, show **Target date passed** in red and offer **Reschedule**. Keep **+ Add** available below it. Reschedule lets the user choose a new date and review the required contribution.
- Once fully funded, use the completed card even if the target date has passed.

**The calculation**

- What is left, divided by the whole days, weeks or months until the date, rounded up to whole pesos. Example: ₱8,000 left on December 22, until April 30, is 129 days, so 18 weeks: ₱445 per week.
- Less than one whole period left counts as one: all that is left.
- It is calculated again whenever the goal is shown, so it goes up after a missed week and down after extra savings.
- **(detail)** Months are counted from day to day: December 22 to April 30 is 4 months, to April 21 is 3.
- **(detail)** The date starts at the last day of the month, four months from now. The latest is December 31, 2100.
- **(detail)** Keep the typed amount when the switch goes on, so that switching off brings it back.
- **(detail)** On the target date itself the goal counts as passed, in the same way as in the mockup.

### Goal savings and Wallet

Breakdown ends with Available Balance or Overspent. Move to goal and Move Extra are retired. Keep transfer actions, sheets and prompts out of the current flow.

Add savings directly within a goal. These savings do not create Wallet entries. Unspent Wallet balances continue to carry over automatically.

**Implementation note:** Preserve existing amounts and backup compatibility. The decision to remove the feature does not authorize deleting historical savings or Wallet entries.

## 8. Insights

### Monthly and Yearly

Under Spending breakdown, use a yellow lightbulb nudge such as “**Bills** make up **50%** of your spending.” Use the actual leading category and rounded share. Hide the Insights nudge for zero expenses or hidden amounts. Use #FFF3CC in light mode and #483B21 in dark mode. Wallet analytics has its own privacy behavior in section 5.

In Monthly and Yearly, show Savings and Expenses as text above their amounts without a dot, square or other marker beside either label. Keep the filters, chart points and category color markers.

The approved Insights walkthrough covers 20 screens. Use the following rules for Build 30.

- Monthly shows interactive weekly bars, Savings and Expenses filters, a compact comparison opening a detail sheet, and a category donut with label and transaction details. Yearly shows monthly trend lines, highlights and a three-month preview opening the full breakdown. Support light and dark modes, empty states and hidden amounts. Use actual offline entries.
- **Spending comparison starts in the second recorded month at the earliest.** Hide it on first use, in the first recorded month, in future months and whenever either comparison period lacks expenses. Determine eligibility from entry history, including restored or imported entries. Compare against the immediately preceding calendar month. Never skip a gap to find an older month.
- For the current month compare equivalent elapsed days. For past months compare whole months. When ineligible, omit the card and its spacing so Spending breakdown moves up. When eligible with amounts hidden, mask the comparison and suppress revealing details.

The source directory is named [overview](../src/features/overview).

### Spending breakdown

- Use the monthly category donut and ranked category rows with shares and amounts. Open a category for its transactions. **See all** opens the label breakdown, where selecting a label shows its entries.
- Combine labels case-insensitively and round displayed shares independently. The breakdown covers the selected month even when a week is selected.
- For a month with savings alone, show “No expenses recorded”. When amounts are hidden, keep the heading and “Amounts hidden” only. Suppress the donut, rows, nudge and drill-down. Wallet analytics has its own hidden layout in section 5.

### Month comparison

- Open the comparison details from the compact Monthly card.
- Show the change in spending or “Spent the same”, followed by the actual date ranges or “Whole months”.
- Two bars: this month in red, the month before in gray. The longer one fills the track.
- Below a line, the labels with a difference, largest difference first, at most five: "↓ ₱3,000 less" in green, "↑ ₱300 more" in red. The arrow and the word carry the meaning, not only the color.
- Compare the current month through today with the equivalent prior period. Future-dated ledger expenses can appear in full-month Insights totals. Unpaid Dues schedules never contribute to those totals.
- Apply the eligibility rules above. In hidden mode keep only “Compared with [month]” and “Amounts hidden”. Disable the detail sheet.
- **(detail)** Labels in other capitals count as one, and an expense without a label is "No label", as in "Expenses by label".
- **(detail)** A label that is only in one of the two months counts as ₱0 in the other.
- **(detail)** When last month is shorter, all of it counts. On March 30, that is the whole of February.
- **(detail)** Screen readers hear one sentence for each row: "Groceries, ₱300 more".

## 9. Settings

Settings ends with the app version. The Android build number is tracked separately in the release status above.

Keep appearance, Payday, security, notification preferences, files and data management accessible from Settings.

**Security**

- App lock is one row with an arrow and the current value: “Off”, “Fingerprint” or “PIN”. It opens its own page, “App lock”, with a back button.
- The page has a “Fingerprint” switch, a “PIN” switch (icon `assets/icon/pin icon.svg`) and “Change PIN” while PIN is on. Below: “App lock asks for your fingerprint or a PIN when you open Savely.”
- Only one is on at a time. Turning one on turns the other off. A switch moves only after the fingerprint or PIN is confirmed.
- Authenticate with the current method before changing or disabling the lock.

**Notifications**

Settings → Bill reminders controls legacy reminders with a single Days before choice of 0, 1 or 3. Dues supports the separate multi-select timing and plan overrides described below. The backup reminder is an in-app card.

**Files**

- Files contains Back up, Restore backup, Import and export, then Backup reminder. Delete all data is in the Data group.
- “Import and export” opens its own page with a back button: Export CSV, Import CSV, and “CSV files open in Excel. They hold your Wallet entries, not your goals.” Both rows work as before.
- Back from App lock or Import and export returns to Settings.

### What the rows do

- **Appearance:** a Light / Dark switch. Until the user picks one, the app follows the phone.
- **Back up** saves the ledger, goals, schedules and applicable payment allocations through the system file picker. See section 2 for supported formats.
- **Restore backup** validates the whole file before applying it. When local data exists, confirm replacement as shown in section 11. An empty app can restore directly.
- For an invalid file, leave data untouched and show “This file can’t be restored.”
- **Delete all data**, in red. Asks first, ends on Wallet.
- Disable Back up and Delete all data only when entries, goals and Dues plans are all empty.
- The backup note: “Deleting the app deletes your data. Save a backup file to keep it.”

### Backup reminder

- Place “Back up your data” below the Wallet month bar with the last backup date or “No backup yet”, a quiet Back up text action and a dismiss control.
- It shows when the last backup is 30 days old or older. Without any backup, it shows 30 days after the date of the first entry.
- Show only in the current month with at least one ledger entry and the reminder enabled.
- "Back up" does the same as Back up in Settings. The card goes away once the file is saved. If the user closes Android's save screen, the card stays.
- × hides the card for 7 days.
- Settings has a “Backup reminder” switch under Files. It is on at first.
- This is a card inside the app, not a phone notification. Do not ask for the notification permission.

### Dues reminders

- Open Reminder settings in Dues to enable Dues reminders and preview notifications. Default timing is one day before. Support 3 days before, 1 day before and On the due date, including multiple selections, individual overrides and Off. Summarize timing in the Remind me row.
- Schedule local notifications around 8 AM. Handle denied permission with a path to phone settings. Group payments by due date. Recalculate counts and totals after payment. Cancel completed plans, skip elapsed reminders and cancel all on data deletion.
- Use the background-free Savely mark adapted to theme where platform presentation allows. Lead with the deadline and use one short line for the payment or group. Keep item lists and payment controls inside Dues. Hide names and money when locked or amounts are hidden. See the [notification examples](HANDOVER-DUES.md#approved-notification-ui).

### Export and import CSV

**Settings**

- Both rows are on the page “Import and export” (see “Settings”).
- **(detail)** Export CSV is gray when there are no entries.

**The file**

| Date | Type | Label | Amount |
|---|---|---|---|
| 2026-12-10 | Expense | Electricity | 500.00 |

- Export ledger entries oldest first as Expense, Savings or Monthly budget. A payment covering several months exports once. CSV carries no goals, schedules, icons or allocation details. Use a Savely backup to preserve those relationships.
- **(detail)** Name: `savely-2026-12-22.csv`. UTF-8 with a byte order mark, so that Excel shows letters like ñ correctly.
- **(detail)** A label that starts with `=`, `+`, `-` or `@` gets a `'` in front, so that Excel does not run it as a formula. Import removes it again.

**Export:** Android's save screen, then "Saved" beside the row. If saving fails: "The file wasn’t saved. Your data is safe. Check the free space on your phone." with Try again and Cancel.

**Import:** Android's file picker, then a check of the whole file, then the sheet "Import CSV".

- The sheet shows the file name, "18 of 25 rows will be added" or "All 18 rows will be added", and the totals of Monthly budget, Savings and Expenses.
- Rows with a problem are listed under "4 rows can’t be added", with the row number as in Excel and the reason (see "Invalid contents"). A long list scrolls inside the sheet, at most 300 high. The rest of the sheet stays in place.
- The note says how many rows are already in Savely.
- "Import" adds the good rows. It never replaces or deletes anything. Then Wallet opens the newest month that was added.
- Commit all accepted rows together. Roll back the entire import if saving fails.

| When | Text | Buttons |
|---|---|---|
| Not a CSV file | This file can’t be read. Choose a CSV file. In Excel, use “Save as” and pick CSV. | Choose another file, Cancel |
| A column is missing | The Amount column is missing. The first row needs Date, Type, Label and Amount. Export a file from Savely to see an example. | Choose another file, Cancel |
| Columns of something else | No budget entries in this file. Its columns are Name, Phone and Email. Savely needs Date, Type, Label and Amount. | Choose another file, Cancel |
| Empty, or only column names | This file has no rows. Add one row for each entry, below Date, Type, Label and Amount. | Choose another file, Cancel |
| Dates like 03/04/2025 | Which date is 03/04/2025? Dates in this file can be read in two ways. | March 4, 2025; April 3, 2025; Cancel |
| Nothing new | Nothing to import. All 25 rows are already in Savely. | OK |
| Saving stops halfway | The import failed. Nothing was changed. Your data is as it was. | Try again, Cancel |

**Invalid contents**

Savely checks every row before anything is added. A row with a problem is never changed, guessed or added.

| Problem in the row | Reason shown |
|---|---|
| Date is empty | No date |
| Date cannot be read | Not a date: Dec |
| Day does not exist | No such date: 2025-11-31 |
| Year outside the limits | Year must be 2000 to 2100 |
| Type is empty | No type |
| Type is not one of the three | Unknown type: Bills |
| Amount is empty | No amount |
| Amount cannot be read | Not an amount: 1,2OO |
| Amount is zero or negative | Amount must be more than ₱0 |
| Amount is too high | Amount is over ₱9,999,999.99 |
| Label is too long | Label is over 40 characters |
| More values than columns | Extra comma in this row |

- **No good row at all:** the sheet says "None of the 12 rows can be added", without totals. "Import" is gray, and a black button "Choose another file" is at the bottom. The note says: "Nothing was changed. Fix the rows in Excel, save the file as CSV and choose it again."
- **(detail)** A row with two problems shows both: "No date, no amount".
- **(detail)** The text from the file is cut after 20 characters with "…", so that a long text cannot fill the sheet.
- **(detail)** Rows that are completely empty are skipped and not counted.
- **(detail)** A thousands comma needs three digits after it. "500,00" is therefore "Not an amount", never ₱50,000.
- **(detail)** An amount like 1,200 without quotes splits into two values. That is why a row with more values than the column names is refused: otherwise Savely would add ₱1.
- **(detail)** In a file with semicolons, the reason is "Extra semicolon in this row".
- **(detail)** When Date, Type or Amount appears twice in the first row: "There are two Amount columns. Keep one and choose the file again." with Choose another file and Cancel. When several columns are missing, name them all: "The Date and Amount columns are missing". When none of the four is there, it is "No budget entries in this file". Show at most three of its column names.

**Reading the file (detail)**

- Columns can be in any order, and extra columns are ignored. Capitals do not matter. Commas and semicolons both work as separators.
- Amounts can have ₱ and thousands commas. The limits are the same as in the app: more than ₱0, at most ₱9,999,999.99, years 2000 to 2100, labels of 40 characters.
- Dates: `2025-12-10`, or with slashes. Ask only when no date in the file settles it: 25/12/2025 can only be day first.
- An empty label becomes the default one, as in the entry sheet.
- A row is already in Savely when date, type, label and amount are all the same. Count them: two equal rows in the file and one in the app add one.

- Import also reads files with the old Windows letters (Windows-1252), so that ñ stays ñ.

## 10. App lock

**Settings**

How App lock is turned on and off is in “Settings” above.

- Fingerprint chosen, but none saved on the phone: "No fingerprint on this phone. Add one in the settings of your phone, or use a PIN." with OK.

**Fingerprint**

- Android draws this window itself, so it looks different from the mockup. Savely only sets the title: "Unlock Savely", "Use your fingerprint", "Change app lock", "Turn off app lock" or "Confirm it’s you".
- The phone's own PIN, pattern or password must work as a fallback.
- Behind it is the mark from the launch screen. If the user closes the window, an "Unlock" button at the bottom opens it again.

**PIN**

- Savely's own PIN, 4 digits. It is typed twice to set it. When the two differ: "The PINs don’t match. Start again."
- After 5 wrong tries: "Too many tries. Wait 30 seconds.", counting down, with red circles and the number pad gray. The modal does not open on this fifth try. **(detail)** Closing the app does not reset the tries or the wait.
- "Forgot PIN?" on the lock screen asks for the phone's own fingerprint or lock ("Confirm it’s you"), then the user sets a new PIN. No data is lost. The architect approved this, knowing that whoever knows the phone's PIN can also open Savely.
- **(detail)** "Forgot PIN?" on a phone without any screen lock: "No screen lock on this phone. Set one in the settings of your phone first." with OK.

**PIN setup and confirmation**

- A lock icon stands where a PIN is chosen, changed or confirmed in Settings (not on the unlock screen, see below). One color: `ink`, with the keyhole in `bg`. No green or yellow. The drawing is the `.padlock` SVG in the mockup, 112 × 124.
- The screen behind Android's fingerprint window keeps the Savely mark.
- Tapping the lock opens nothing. It is a nudge: the lock wiggles, the four circles hop one after the other, and "Tap the numbers to enter your PIN" shows in gray below them until the first digit. During the 30 seconds of waiting it does nothing.
- The delete key is hidden while no digit is typed. It shows from the first digit and hides again when the last one is deleted. Its place stays empty, so the other keys do not move. This is only for the PIN, not for the number pad for amounts.
- **(detail)** With "Remove animations" on, only the text shows. Screen readers hear the lock as a button: "Locked. Show how to open".

**Incorrect PIN**

- The four circles turn red and shake, and a modal opens in the center of the screen: "You entered an incorrect PIN." and below it "For safety, please enter the correct PIN."
- Two buttons side by side: "Reset PIN" on the left is the main button (`ink`), "Retry" on the right is gray.
- "Retry" closes the modal and empties the circles. **(detail)** The back button does the same, a tap beside the modal does nothing.
- "Reset PIN" does the same as "Forgot PIN?": the phone's own fingerprint or lock first, then a new PIN. No data is lost. "Forgot PIN?" stays on the lock screen.
- **(detail)** The modal also opens when the PIN is asked in Settings. After "Reset PIN" there, the user is back in Settings with the new PIN, and the lock stays on.
- When the two PINs differ while choosing one, there is no modal. That text stays as it was.

**When it locks (detail)**

- With App lock enabled, require authentication on startup, after at least 60 seconds away or when the clock moves backward while away.
- Not while Android's own save or file screen is open for a backup or CSV file.
- The list of recent apps must not show amounts while the lock is on.

**Safety (detail)**

- Never store the PIN itself. Store a salted hash in the phone's secure storage, together with the number of wrong tries.
- The PIN and the lock setting are not part of the backup file. Restore and Delete all data do not change the lock.
- The lock keeps people out of the app. It does not encrypt the data, and backup and CSV files are not locked.

Use the system authentication prompt. Verify biometric enrollment, device credential fallback and PIN recovery on a physical Android phone.

- While App lock is on, Android blocks screenshots of Savely.

### Unlock screen with PIN

Both states of this screen are centered between the top and the bottom, and the logo glides up and shrinks to make room for the number pad.

This flow applies to unlocking Savely. Settings uses the PIN setup and confirmation screen.

**First:** the Savely logo, centered. Below it a “PIN” button, and below that “Forgot PIN?”. No number pad and no lock icon.

- The button is a squircle, 76 by 76, radius 24, with the icon `assets/icon/pin icon.svg` 36 wide. Light: dark gray `#2c2c2e` with a white icon (softer than `ink`, approved on 2026-12-26). Dark: `ink` with a dark icon. “PIN” below it, 15, weight 600.
- “Forgot PIN?” does what it did before.

**After a tap on PIN**, on the same page:

- The logo moves up and gets smaller (288 to 200 box, 0.35 s). The number pad comes up from below (0.35 s, same curve as sheets).
- “Enter your PIN”, the four circles, the number pad and “Forgot PIN?” show. The PIN button is gone and there is no lock icon, so no lock nudge here.
- Wrong PIN, the modal and the 30 seconds of waiting stay as in 0.1.1.
- Choosing, changing or confirming a PIN in Settings keeps the screen with the lock icon.
- **(detail)** Screen readers hear the button as “Enter PIN”. With “Remove animations” on, the pad simply appears.
- **(detail)** When the app locks again, it starts from the first state.

## 11. Sheets and questions

- Sheets slide up from the bottom, dim the page behind them by 35%, and follow the finger. Pulling down, tapping outside and Cancel all close them.
- Behind the tall sheets (entry, goal) the page shrinks to 92%, as on iOS.
- Closing with something filled in or changed asks first.
- **Android's back gesture** closes one thing at a time: first an open question (same as its safe button), then the sheet (it asks first when something is filled in or changed), then the Expenses or goal screen. The mockup does not show this.

Sheet confirmations show the destructive action first and the safe action below it. Payment reversal uses a native alert with Cancel and Reopen. Bold text in the deletion examples is the dialog title.

| When | Text | Buttons |
|---|---|---|
| Close a new entry | Discard this entry? | Discard, Keep editing |
| Close a new goal | Discard this goal? | Discard, Keep editing |
| Close a new goal saving | Discard this amount? | Discard, Keep editing |
| Close an edit | Discard your changes? | Discard, Keep editing |
| Delete an individual Wallet expense | **Are you sure?**<br>Delete this expense? | Delete, Cancel |
| Delete a legacy recurring bill entry | **Are you sure?**<br>“Internet” is filled in every month. Stopping the series can’t be undone. | Delete only December, Delete and stop the bill, Cancel |
| Delete a saving or budget entry permanently | **Are you sure?**<br>This ₱500 saving will be deleted. You can’t undo this. | Delete, Cancel |
| Reverse an allocated payment | **Reopen all covered amounts?**<br>Show “Your Wallet expense will stay.” for a Wallet-origin expense or “This removes one Wallet expense of ₱1,500.” for a Dues-origin expense. | Cancel, Reopen |
| Delete a goal | Are you sure? “New phone” and its ₱2,000 savings will be deleted. You can’t undo this. | Delete, Cancel |
| Restore a backup over existing data | Are you sure? Your data will be replaced by the backup from December 22, 2026. You can’t undo this. | Restore, Cancel |
| Delete all data | Are you sure? All your entries, goals and dues will be deleted. You can’t undo this. | Delete, Cancel |

**Undo appears after a reversible deletion.** Never show “You can’t undo this” for that action. In the recurring bill prompt, the warning applies only to stopping the series. Substitute the actual label, month, amount and entry type in these examples. For a goal without savings, leave out “and its ₱… savings”.

More questions belong to their feature: bills, App lock, reminders, receipt scan and CSV import.

## 12. Home screen widgets

| Widget | Size | Shows | Tap opens |
|---|---|---|---|
| This month | wide | Money bar, Savings, Expenses, Extra | Wallet |
| By week | wide | The graph of Insights, Savings and Expenses for each week | Insights |
| Extra | small | Extra and the month | Wallet |

- Same colors as the app, light and dark, following the phone. **(detail)** Expenses are red here too.
- **With App lock on or amounts hidden:** "₱••••" with a gray bar, and "Amounts hidden" in place of the graph in By week. The widgets never show an amount then.
- Before the first entry: ₱0 with a gray bar, and "Add your first entry to see your weeks here." in By week.
- Widgets use the current calendar month and its ledger totals regardless of the month selected in the app. Extra is the widget label for the remaining balance.
- **(detail)** When overspent, "Extra" becomes "Overspent" with the negative amount in red, as on Wallet.
- **(detail)** Update all widgets after each change of an entry or a budget, after import, restore and "Delete all data", when App lock or the eye changes, and when the app starts or goes to the background.
- **(detail)** Appearance set to Light or Dark in Savely does not change the widgets. They follow the phone.
- **(detail)** The name of the month is always visible, because after midnight on the 1st a widget still shows the old month until Savely opens.

## 13. Technical rules

React Native and Expo (SDK 58), TypeScript, SQLite. Android first. Read [AGENTS.md](../AGENTS.md) before writing code.

- **Widgets** use the native Android layouts in [home-widgets](../modules/home-widgets). Verify resizing and theme changes on device.
- **Receipt scan:** a small module of our own around the bundled ML Kit, in `modules/receipt-reader`. The rules for choosing the amount are in `src/domain/receipt.ts`, with tests. Only words inside the white frame count. The other pills are the largest amounts with two decimals.
- **ML Kit does try to send usage data.** On the emulator Android refused it, because Savely has no internet permission, and the app went on. Never unblock `android.permission.INTERNET` while ML Kit is in the app.
- **Privacy** persists the Wallet eye setting locally outside backups. Refresh widgets and local reminder content when privacy or App lock changes.
- **Goal with a target date:** when no amount was ever typed in "I will save", the calculated amount is stored, and it appears there when the switch goes off.
- **Private wins over empty:** with App lock on or amounts hidden, the widgets show "₱••••" also before the first entry.

### Permissions and libraries

- Keep internet access blocked for the bundled scanner. Verify the merged release manifest after dependency changes.
- Use the Android notification channel before requesting permission. Schedule local DATE triggers for the resulting reminder groups. Verify delivery after restart on a phone.
- Do not ask for the exact alarm permission. That is why every text says "around 8:00 AM".
- Keep VIBRATE blocked. Check actual sound and delivery against Android channel and device settings.
- Check the merged manifest here too: no push service is needed.
- On restore, check notification permission before scheduling reminders. Disable legacy Bill reminders if permission is unavailable. Preserve the distinction between saved Dues timing and permission to deliver.
- Goals from a backup of 0.1 or 0.1.1 have no target date.

### Performance reference

[Earlier performance plan](PLAN-V0.1.2-POLISH.md) records historical decisions. Use sections 4 and 7 for current launch and goal behavior.

## 14. Open points

- A daily reminder remains outside Build 30. Retain “Extra” on widgets until a wording change is approved.
- Large phones, tablets and landscape. The design was made for one phone size, upright.
- Verify contrast outdoors, including card labels and muted dividers in both themes.
- The expense icons come from SVG Repo (see the comments in the files). Check each license before they go into the public repository.

## 15. Verification and phone testing

Development completed automated and emulator checks. Confirm the following on a physical phone before closing acceptance.

- **Build 29 → 30 regression.** Schedule a January bill and installment on December 29. Neither may appear as a December expense without a payment. Test early payment, payment in January, late payment, existing-expense reuse and Undo. Confirm each actual payment appears just once in its paid month.
- Back up Build 29 and install Build 30 over it. Check existing balances, due links, goals, reminders and privacy settings. Reopen offline twice to check migration idempotence. Separately test restoring an older backup and a format 8 backup with partially paid occurrences.
- Repeat the section 6 example from Dues and Wallet independently. Test partial settlement, manual allocation, excess, duplicates, edit, Undo, reminders and analytics. Confirm no double deduction or automatic posting at rollover.
- Test the savings suggestion threshold, safety buffer persistence, manual input, shortfall warnings and hidden previews. Confirm a cancelled preview changes no ledger entries.
- Check both themes, text size, all five tabs, skipped payday, chart hiding and selection restoration, repeated payment taps and Undo.
- Compare a future ledger entry with an unpaid plan. Only the ledger entry can appear under Scheduled in See all and Future entries in Breakdown. Verify both stay out of posted activity until eligible.

- Wheel, sheet and swipe movements with a finger.
- The blurred tab bar and rolling numbers on a slower phone.
- The phone's own keyboard: it must not cover the Label, From or Name field.
- TalkBack: every icon button needs a spoken name. The mockup already has them as `aria-label`.
- The fingerprint window with its fallback to the phone's PIN, also on a phone without a fingerprint.
- The lock after switching apps, and the picture in the list of recent apps.
- A file saved by Excel, also with letters like ñ and with dates in the local format.
- Settings now scrolls: nothing may hide behind the tab bar.
- TalkBack on the PIN screen: it reads how many digits are filled in, never the digits themselves.
- Reading real receipts, and the time it takes.
- Reminders after a restart of the phone, with battery saver on, and with App lock on.
- Widgets in light and dark, at other sizes, and with amounts hidden. After hiding amounts, no old amount may stay on the home screen.
- Check large amounts such as ₱9,999,999.99 in the This month widget.
- Recheck blocked INTERNET permission on subsequent release builds. Check the current Wallet labels outdoors.
- The row of expense icons and the shorter number pad.

## 16. Pictures and mockups

These earlier mockups are historical references only. Use the Build 30 rules and current walkthroughs listed at the top for implementation and testing.

| Version | All screens | Mockup |
|---|---|---|
| 0.1 | [customer-journey.html](design/customer-journey.html), list in [HANDOVER-UIUX.md](HANDOVER-UIUX.md) section 8 | [mockup.html](design/mockup.html) |
| 0.1.1 | [screens.html](design/v0.1.1/screens.html), list in [HANDOVER-V0.1.1.md](HANDOVER-V0.1.1.md) section 9 | [mockup.html](design/v0.1.1/mockup.html) |
| 0.1.2 | [screens.html](design/v0.1.2/screens.html), list in [HANDOVER-V0.1.2.md](HANDOVER-V0.1.2.md) section 9 | [mockup.html](design/v0.1.2/mockup.html) |
