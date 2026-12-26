# Savely: UI/UX handover

Date: 2026-12-22. From: UI/UX chat. To: the coding chat.

Savely is an offline app for one person to track a monthly budget, savings, expenses and goals in Philippine pesos. The design is finished, and every screen is built (version 0.1).

## Start here

1. Look through [design/customer-journey.html](design/customer-journey.html): every screen in the order a customer meets it.
2. Open [design/mockup.html](design/mockup.html) in a browser and tap through it. The left phone is a new phone in dark mode, from the first open. The right phone is the full app with sample data.
3. Read sections 1 to 5 below before coding. They hold the rules that pictures cannot show.
4. Ask the architect about the open points in section 6 when you reach them. Do not decide them yourself.

**When two sources disagree:** follow the mockup for how something looks and moves, and this file for rules, amounts and texts.

### Who decides

The user is the architect and approves every design decision. Claude designs and codes. A change to an approved screen goes back to the UI/UX chat first, so that the mockup, the journey and this file keep matching each other.

### Files

| File | What it is |
|---|---|
| [design/customer-journey.html](design/customer-journey.html) | All screens in order, with a short note for each. Works without internet |
| [design/mockup.html](design/mockup.html) | The working mockup, from onboarding on (without the launch screen). Open it with internet on: without it, some icons show as words, such as "chevron_left" |
| `design/screens/` | The same pictures as separate files, 780 × 1688 (twice the screen size). Listed in section 8 |
| `design/icons/` | 11 icons as SVG |
| `design/onboarding/` | The 3 onboarding pictures |
| `design/app-icon/` | The app icon: layers for Android, and the picture for Google Play |

### Status

| Part | Status |
|---|---|
| Onboarding, Wallet (both sides of the Total amount card), Expenses screen, new entry, edit and delete | Approved |
| Goal tab, one goal, new and edit goal | Approved |
| Month wheel, Insights, Settings, light and dark mode | Approved |
| App icon and launch screen | Approved |
| Text size | Decided: always normal size |

**MVP:** decided by the architect on 2026-12-23. The app as built, version 0.1, is the MVP, with every change made since the first idea. Where the first idea differs, this file is right: the app opens on Wallet instead of a goal-only home, and there is no Deductions card, because it always equals Expenses.

**Version 0.1.1:** six new features, approved on 2026-12-23 and not built yet. They have their own file: [HANDOVER-V0.1.1.md](HANDOVER-V0.1.1.md). This file and the pictures here describe version 0.1.

## 1. Fixed requirements

- Native mobile app, Android first. iOS may follow.
- Works fully offline. No login, no account, no network calls.
- Data stays after the app is closed or terminated.
- Currency is the Philippine peso only.
- Feels like an iOS app (Apple Human Interface Guidelines), but uses no Apple fonts or symbols: they are not licensed for Android.
- Text always shows at normal size. The app must **not** follow the text size set on the phone, so turn font scaling off.
- The name is **Savely** (Save + Wisely). It was "SaveIt" before, so the project folder still has the old name. Use Savely in the app and its code.

## 2. Data

Store amounts as whole centavos (integers), never as decimals. Store dates as calendar dates (`2026-12-22`), without a time or time zone.

| Record | Fields |
|---|---|
| Entry | type (`expense`, `savings` or `budget`), amount, label, date |
| Goal | name, price, planned amount, period (`day`, `week` or `month`), list of savings |
| Goal saving | amount, date |
| Settings | look (`light`, `dark` or not chosen yet), onboarding done, date of last backup |

- Keep the order in which entries were added. Lists sort by date, newest first; on the same date, the last one added comes first.
- Maximum 5 goals.
- Goal savings are separate from Wallet. They never change a Wallet or Insights amount.

### Wallet amounts for the chosen month

| Amount | How it is calculated |
|---|---|
| Monthly budget | Sum of the month's budget entries |
| Savings | Sum of the month's savings entries |
| Expenses | Sum of the month's expense entries |
| Carried over | All earlier months together: budget − savings − expenses. Can be negative |
| Total amount | Monthly budget + Carried over |
| Result | Total amount − Savings − Expenses |
| Extra | The result, or ₱0 when the result is negative |
| Overspent | The negative result, or ₱0 when there is none |

Calculate Carried over from the entries each time. Do not store it, so that fixing an old entry corrects every later month. Spending more than the budget is allowed and never blocked.

Check with the sample data, December 2026: Monthly budget ₱10,000, Carried over ₱7,400, Total amount ₱17,400, Savings ₱1,000, Expenses ₱1,600, Extra ₱14,800.

### Goal amounts

- Saved = sum of the goal's savings. Left = price − saved, never below ₱0.
- Percent = saved ÷ price, rounded **down**, at most 100%.
- Time left = left ÷ planned amount, rounded **up** to whole periods, counted from today. Shown as "16 weeks · Apr 2027". Leave out the month when the end is in the year 2100 or later.

### Writing amounts and dates

- `₱17,400`. Show centavos only when there are some: `₱99.50`.
- Negative: `−₱1,600`, with a real minus sign (−) before the peso sign.
- Month: "December 2026". Day heading in lists: "Tuesday, December 22". Goal saving: "December 22, 2026". Last backup: "Dec 22, 2026".

## 3. Look

Sizes are in dp, for text in sp with scaling off. The mockup screen is 390 × 844. Other widths stretch the cards; the side margins stay 16.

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
| Expenses (text, bars) | `#f2b705` | `#f2b705` |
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

Green always means savings and yellow always means expenses. The architect chose the bright yellow knowing that it has low contrast on white (1.8 to 1), so do not change it, and always show a text label beside it.

### Text

Font: **Inter** (400, 500, 600, 700), with equal-width digits (`tnum`). Bundle the font in the app.

| Use | Size / line | Weight |
|---|---|---|
| Amount in a sheet | 56 / 64 | 700 |
| Total amount | 44 / 53 | 700 |
| Onboarding title | 32 / 38 | 700 |
| Title of Expenses and goal screens | 28 / 34 | 700 |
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

### Shapes and spacing

- Screen side margin 16, gap between cards 12, card padding 16, card corners 20.
- Pill buttons: 44 high, fully round. Sheets: top corners 36. Question box: corners 32.
- Sheet header (changed 2026-12-26): “Save”, “Create” and other actions are plain bold text like “Cancel”, gray when disabled, not pills. A long title is cut with “…” and never narrows the buttons.
- Touch areas are at least 44 × 44, also for small icons like the eye.
- Tab bar: floating, 64 high, 16 from the sides and 24 from the bottom, fully round, soft shadow.
- Progress bar and Wallet bar: 16 high, fully round.

### Icons and pictures

- `design/icons/`: the architect's icons, cut to one color so the app can tint them. Originals are in `assets/icon/`.
- Names that are easy to mix up: `eye-open` shows while amounts are visible, `eye-crossed` while they are hidden. `backspace` is for the number pad, `delete` is the trash can.
- From Material Symbols Rounded: `chevron_left`, `chevron_right`, `expand_more`, `check_circle`, `contrast`, `upload_file`, `restore_page`, `settings`.
- `design/onboarding/`: the three pictures with a transparent background. Use these, **not** the files in `assets/icon/onboarding/`: the original wallet has a black background and the original phone has different colors.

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

| What | How |
|---|---|
| Sheets open and close | 0.35 s, `cubic-bezier(.32,.72,0,1)` |
| Screens slide in from the right | 0.3 s, same curve (onboarding pages 0.4 s); the screen behind moves 25% to the left |
| Going back | The screen follows the finger from anywhere, as on iOS 26. Android's own back gesture and the back icon still work |
| Touch | What is tapped dims to 50% at once. Number pad keys get a gray background |
| Haptics | A small tick for each row of the month wheel, a new tab and a switch. A confirming tap after saving or deleting |
| Rolling numbers | Each digit slides from old to new, 0.4 s, `cubic-bezier(.2,.8,.2,1)`. The first amount after opening is simply there |
| Bars and graph | 0.4 s |
| Card flip | 0.4 s around the vertical axis |

Rolling numbers are used for Total amount, Extra, Overspent, and a goal's Saved and Left. When the phone is set to remove animations, show the end state at once.

## 4. Screens

### Tab bar

Wallet, Goal, Insights, Settings. The app opens on Wallet. The bar stays visible on the Expenses and goal screens. Tapping a tab closes those screens.

### Launch screen

- Shows only while the app loads. Do not make the user wait for it.
- The mark alone in the center, no text: `foreground.svg` on `#f2f2f7` in light mode, `foreground-dark.svg` on `#1c1c1e` in dark mode. It fits Android's own launch screen as it is: the file is shown 288 wide, and the mark stays inside the 192 circle.
- Then it opens onboarding the first time, and Wallet every other time.

### Onboarding (first open only)

- Three pages with a picture and a title: "See where your money goes", "Save for what you want", "Private and offline".
- One thin bar at the top fills by a third per page: black in light mode, white in dark mode.
- One black "Get started" button on all three pages. It goes to the next page; on the third it opens Wallet at ₱0.
- Swiping works both ways. No back button, no Skip, no text under the titles, no budget question.

### Wallet

From top to bottom:

1. **Month bar:** arrows go one month back or forward. Tapping the month name opens the month wheel. Range: January 2000 to December 2100. Future months are allowed. Wallet and Insights share the chosen month. The app starts on the current month.
2. **Total amount card**, 262 high: label with the eye icon, flip icon at the top right, the big amount, a black "Add" pill, a bar, then Savings and Expenses side by side.
   - The bar shows savings (green), expenses (yellow) and what is left (gray), with 2 between the parts.
   - The flip icon turns the card to **How Extra adds up**: Monthly budget, + Carried over, − Savings (green), − Expenses (yellow), a line, then Extra. Same height as the front, so the cards below do not move. When overspent, the last row says "Overspent" in red.
3. **Four small cards:** Extra, Overspent, Monthly budget, Carried over. They cannot be tapped. Overspent is a gray ₱0 in a normal month and red when negative. A negative Carried over is red.
4. **Expenses card:** the month's total in yellow, and "See all".

**Eye icon:** hides every amount on Wallet, its lists and Insights as "₱••••", and shows them again. Goal amounts stay visible. While hidden, the bar is gray and nothing is red, so colors do not give an amount away. Screen readers hear "Amount hidden".

### Expenses screen (See all)

- Slides in from the right. Back icon at the top left, title in the center.
- A switch: Expenses, Savings, Monthly budget. It always opens on Expenses. The title and total follow it: yellow, green, black.
- A card with the month name and its total, then the entries grouped by day, newest first.
- Each row has a label, an amount and a small gray pencil. Tapping the row opens it for editing.
- Empty: "No expenses yet", "No savings yet", "No monthly budget yet". Leave out "yet" for past months.

### New entry sheet

- Opens from "Add" on Wallet. Cancel at the top left, title "New entry", Save at the top right.
- Expense, Savings and Monthly budget each keep their own amount and label. Save adds only the type that is shown.
- Switch: Expense (chosen first), Savings, Monthly budget.
- Big amount, then the fields, then the number pad.
- Expense has "Label" with the hint "Electricity, food…". Monthly budget has "From" with the hint "Income". Savings has no text field. Labels can be 40 characters.
- An empty label is saved as "Expense", "Savings" or "Monthly budget".
- The date starts on today. When another month is open, it starts on the 1st of that month. Range: 2000 to 2100.
- Save is gray until the amount is more than ₱0.
- After saving, Wallet goes to the month of the entry.

**Number pad:** 1 to 9, point, 0, backspace. At most 7 digits before the point and 2 after it.

### Editing and deleting

- The same sheet, filled in, titled "Edit expense", "Edit saving" or "Edit budget entry". No type switch.
- Save stays gray until something valid has changed.
- A red "Delete expense" row (or saving, budget entry, goal) sits above the number pad. It asks first.

### Goal

- Top: "2 of 5 goals". Then one card per goal, in the order they were made.
- Card: name and price, percent in green, progress bar, Saved and Left, a line, then time left with the plan ("₱500 per week") and a black "View" pill.
- When the goal is reached: "Goal reached" with a green check instead of the time left.
- A round + button, 56 wide, at the lower right just above the tab bar, centered over the Settings tab. When the list is long it sits after the last card, so it never covers a button. It turns gray at 5 goals.
- Empty: goal icon, "No goals yet", "What are you saving for?", and a "New goal" button. No + button then.

### One goal

- Slides in from the right after "View". Back icon, goal name as the title, pencil at the top right.
- The same card, with "Price" in place of the name and an "Add" pill. "Add" is gone once the goal is reached.
- Below it, "Savings": one row per saving with its date, amount and pencil. Empty: "No savings yet".
- "Add" opens a sheet titled with the goal's name: amount, date (today at the latest) and number pad.

### New goal and Edit goal

- Fields: Name (40 characters, hint "New phone"), Price, "I will save". Tapping Price or "I will save" sends the number pad there; a green line shows which one is active.
- Switch: Per day, Per week (chosen first), Per month.
- As soon as both amounts are filled in, it shows the time left, for example "16 weeks · Apr 2027". When editing, this counts what is already saved.
- The button says "Create" for a new goal and "Save" when editing. It is gray until the name and both amounts are filled in.

### Month wheel

- Bottom sheet with Cancel, "Month" and Done, and two iOS wheels: month and year. The months repeat without an end; the years run from 2000 to 2100.
- "This month" below it turns the wheels to the current month. Nothing changes until Done.

### Insights

This tab was called "Overview" before. The code and the picture files still use `overview` in their names.

- The same month bar as Wallet.
- **Month card:** "Whole month" with the eye icon, Savings and Expenses, then the graph.
  - Two bars per week, savings and expenses: days 1–7, 8–14, 15–21, 22–28 and the rest (29–31, or 29–30). February has four weeks, plus "29" in a leap year.
  - Bars are 18 wide with 2 between them. The graph has three lines: zero, half and top. Half is the smallest of 1, 2 or 5 × a power of ten that is at least half of the tallest bar. Short amounts: ₱500, ₱1K, ₱1.5M.
  - Tapping a week shows its amounts with the name "December 8–14" and fades the other weeks. Tapping it again goes back to the whole month. Changing the month clears the choice.
  - Amounts hidden: no bars, no amounts at the side, and the text "Amounts hidden".
- **Whole year 2026:** a list with Month, Savings and Expenses: first a Total row, then the months newest first. It follows the year of the chosen month and leaves out months without savings or expenses.
- Month without savings or expenses: "Nothing in December yet" in place of the card, without "yet" for past months. The year section stays, unless the whole year is empty.

### Settings

- **Appearance:** a Light / Dark switch. Until the user picks one, the app follows the phone.
- **Back up:** saves one file with all entries and goals, through Android's own save screen. Shows "Last: Dec 22, 2026" or "Last: never".
- **Restore backup:** opens Android's file picker, then asks, because it replaces everything. No question when the app is empty. Ends on Wallet.
- **Damaged file, or not a Savely file:** change nothing and say "This file can’t be restored." Check the whole file before replacing any data. Use the same box as the questions in section 5, with one "OK" button. This has no picture in the mockup.
- The note "Deleting the app deletes your data. Save a backup file to keep it."
- **Delete all data**, in red. Asks first, ends on Wallet.
- The version: "v0.1".
- Back up and Delete all data are gray when there is no data.

## 5. Sheets and questions

- Sheets slide up from the bottom, dim the page behind them by 35%, and follow the finger. Pulling down, tapping outside and Cancel all close them.
- Behind the tall sheets (entry, goal) the page shrinks to 92%, as on iOS.
- Closing with something filled in or changed asks first.
- **Android's back gesture** closes one thing at a time: first an open question (same as its safe button), then the sheet (it asks first when something is filled in or changed), then the Expenses or goal screen. The mockup does not show this.

Questions come up from the bottom, with the red choice first and the safe choice below it:

| When | Text | Buttons |
|---|---|---|
| Close a new entry | Discard this entry? | Discard, Keep editing |
| Close a new goal | Discard this goal? | Discard, Keep editing |
| Close a new goal saving | Discard this amount? | Discard, Keep editing |
| Close an edit | Discard your changes? | Discard, Keep editing |
| Delete an entry with a label | Are you sure? “Food” will be deleted. You can’t undo this. | Delete, Cancel |
| Delete an entry without a label | Are you sure? This ₱500 saving will be deleted. You can’t undo this. | Delete, Cancel |
| Delete a goal | Are you sure? “New phone” and its ₱2,000 savings will be deleted. You can’t undo this. | Delete, Cancel |
| Restore a backup | Are you sure? Your data will be replaced by the backup from December 22, 2026. You can’t undo this. | Restore, Cancel |
| Delete all data | Are you sure? All your entries and goals will be deleted. You can’t undo this. | Delete, Cancel |

For a goal without savings, leave out "and its ₱… savings".

## 6. Open points

- Large phones, tablets and landscape. The design was made for one phone size, upright.

Decided 2026-12-22: the app is built with React Native and Expo (TypeScript), Android first. The same code can serve a later iOS app.

Offered and not added: daily reminder. App lock is part of version 0.1.1.

## 7. Not tested yet

The design was tested in a browser only. Check these on a real phone first:

- Wheel, sheet and swipe movements with a finger.
- The blurred tab bar and rolling numbers on a slower phone.
- The yellow text outdoors.
- The phone's own keyboard: it must not cover the Label, From or Name field.
- TalkBack: every icon button needs a spoken name. The mockup already has them as `aria-label`.

## 8. List of screens

The number is the stage and the step in the customer journey. Dark mode exists for every screen; stage 8 shows the main ones.

| No. | Screen | Picture |
|---|---|---|
| 1.1 | App icon | [1-01-app-icon.webp](design/screens/1-01-app-icon.webp) |
| 1.2 | Launch screen | [1-02-launch.webp](design/screens/1-02-launch.webp) |
| 1.3 | Welcome 1 | [1-03-welcome-money.webp](design/screens/1-03-welcome-money.webp) |
| 1.4 | Welcome 2 | [1-04-welcome-goal.webp](design/screens/1-04-welcome-goal.webp) |
| 1.5 | Welcome 3 | [1-05-welcome-private.webp](design/screens/1-05-welcome-private.webp) |
| 1.6 | Wallet at ₱0 | [1-06-wallet-empty.webp](design/screens/1-06-wallet-empty.webp) |
| 2.1 | New entry | [2-01-entry-empty.webp](design/screens/2-01-entry-empty.webp) |
| 2.2 | Add the monthly budget | [2-02-entry-budget.webp](design/screens/2-02-entry-budget.webp) |
| 2.3 | Add savings | [2-03-entry-savings.webp](design/screens/2-03-entry-savings.webp) |
| 2.4 | Add an expense | [2-04-entry-expense.webp](design/screens/2-04-entry-expense.webp) |
| 2.5 | Cancel by accident | [2-05-entry-discard.webp](design/screens/2-05-entry-discard.webp) |
| 2.6 | The Wallet fills up | [2-06-wallet-first.webp](design/screens/2-06-wallet-first.webp) |
| 3.1 | Wallet | [3-01-wallet.webp](design/screens/3-01-wallet.webp) |
| 3.2 | How Extra adds up | [3-02-wallet-flipped.webp](design/screens/3-02-wallet-flipped.webp) |
| 3.3 | Amounts hidden | [3-03-wallet-hidden.webp](design/screens/3-03-wallet-hidden.webp) |
| 3.4 | Choose a month | [3-04-month-wheel.webp](design/screens/3-04-month-wheel.webp) |
| 3.5 | A month over budget | [3-05-wallet-overspent.webp](design/screens/3-05-wallet-overspent.webp) |
| 3.6 | Next month | [3-06-wallet-next-month.webp](design/screens/3-06-wallet-next-month.webp) |
| 4.1 | Expenses | [4-01-list-expenses.webp](design/screens/4-01-list-expenses.webp) |
| 4.2 | Savings | [4-02-list-savings.webp](design/screens/4-02-list-savings.webp) |
| 4.3 | Monthly budget | [4-03-list-budget.webp](design/screens/4-03-list-budget.webp) |
| 4.4 | Edit an expense | [4-04-edit-expense.webp](design/screens/4-04-edit-expense.webp) |
| 4.5 | Delete an expense | [4-05-delete-expense.webp](design/screens/4-05-delete-expense.webp) |
| 4.6 | Nothing there yet | [4-06-list-empty.webp](design/screens/4-06-list-empty.webp) |
| 5.1 | No goals yet | [5-01-goal-empty.webp](design/screens/5-01-goal-empty.webp) |
| 5.2 | New goal | [5-02-goal-new.webp](design/screens/5-02-goal-new.webp) |
| 5.3 | Goals | [5-03-goals.webp](design/screens/5-03-goals.webp) |
| 5.4 | One goal | [5-04-goal-one.webp](design/screens/5-04-goal-one.webp) |
| 5.5 | Add to the goal | [5-05-goal-saving.webp](design/screens/5-05-goal-saving.webp) |
| 5.6 | Edit a saving | [5-06-goal-edit-saving.webp](design/screens/5-06-goal-edit-saving.webp) |
| 5.7 | Edit the goal | [5-07-goal-edit.webp](design/screens/5-07-goal-edit.webp) |
| 5.8 | Delete the goal | [5-08-goal-delete.webp](design/screens/5-08-goal-delete.webp) |
| 5.9 | Goal reached | [5-09-goal-reached.webp](design/screens/5-09-goal-reached.webp) |
| 6.1 | Insights | [6-01-overview.webp](design/screens/6-01-overview.webp) |
| 6.2 | One week | [6-02-overview-week.webp](design/screens/6-02-overview-week.webp) |
| 6.3 | Whole year | [6-03-overview-year.webp](design/screens/6-03-overview-year.webp) |
| 6.4 | Amounts hidden | [6-04-overview-hidden.webp](design/screens/6-04-overview-hidden.webp) |
| 6.5 | An empty month | [6-05-overview-empty.webp](design/screens/6-05-overview-empty.webp) |
| 7.1 | Settings | [7-01-settings.webp](design/screens/7-01-settings.webp) |
| 7.2 | Back up | [7-02-settings-backup.webp](design/screens/7-02-settings-backup.webp) |
| 7.3 | Restore a backup | [7-03-settings-restore.webp](design/screens/7-03-settings-restore.webp) |
| 7.4 | Delete all data | [7-04-settings-delete.webp](design/screens/7-04-settings-delete.webp) |
| 8.1 | Settings | [8-01-dark-settings.webp](design/screens/8-01-dark-settings.webp) |
| 8.2 | Wallet | [8-02-dark-wallet.webp](design/screens/8-02-dark-wallet.webp) |
| 8.3 | New entry | [8-03-dark-entry.webp](design/screens/8-03-dark-entry.webp) |
| 8.4 | Expenses | [8-04-dark-list.webp](design/screens/8-04-dark-list.webp) |
| 8.5 | Goals | [8-05-dark-goals.webp](design/screens/8-05-dark-goals.webp) |
| 8.6 | Insights | [8-06-dark-overview.webp](design/screens/8-06-dark-overview.webp) |
| 8.7 | Launch screen | [8-07-dark-launch.webp](design/screens/8-07-dark-launch.webp) |
| 8.8 | Welcome | [8-08-dark-welcome.webp](design/screens/8-08-dark-welcome.webp) |
