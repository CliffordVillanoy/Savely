# Savely 0.1.2: UI/UX handover

Date: 2026-12-24. From: UI/UX chat. To: the coding chat.

Five new features on top of version 0.1.1. The architect approved all 33 screens on 2026-12-24. Built on the same day. The goal card, the locked screen with PIN and the grouped Settings were approved and built on 2026-12-26. Section 10 lists what differs from this plan.

**Still to build:** the sections “Wallet” and “Expense icons and Insights icon” (pictures 9.1 to 10.5). Start only when the architect says so.

## Start here

1. Read [HANDOVER-UIUX.md](HANDOVER-UIUX.md) and [HANDOVER-V0.1.1.md](HANDOVER-V0.1.1.md) first. All their rules still apply. This file lists only what is new or different.
2. Look through [design/v0.1.2/screens.html](design/v0.1.2/screens.html): all 53 screens, light and dark.
3. Tap through [design/v0.1.2/mockup.html](design/v0.1.2/mockup.html) with internet on. The menus below the left phone show the home screen, the reminders, an unreadable receipt and a refused permission.
4. Read section 6 before choosing any library. Receipt scan and widgets both have an open technical question.

Rules marked **(detail)** were not shown to the architect as a picture or a question. They are Claude's proposals. Build them this way, and list them when you report, so that the architect can change them.

The features do not depend on each other. Goal target date and month comparison need no new library or permission, so they are the safest to build first.

## 1. Receipt scan

**The button**

- "Scan receipt" (`photo_camera` icon), a pill in the entry sheet between the amount and the fields.
- It shows only for a new expense, while no amount is typed and "Every month" is off. After the first digit it is invisible but keeps its place, so nothing moves.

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

## 2. Bill reminders

**Settings**

- A new card above "Back up": "Bill reminders" (`event_upcoming` icon), off at first.
- Turning it on asks Android for permission to send notifications. Only then does the switch go on.
- When on, a second row appears: "Days before" (`schedule` icon) with 0, 1 and 3. It starts at 1.
- The note below: "Savely reminds you around 8:00 AM when a bill you marked “Every month” is due." (Changed on 2026-12-26, see Settings. Pictures in section 2 of screens.html still show the old Settings.)
- Not allowed: "Savely can’t remind you. Allow notifications in the settings of your phone first." with Open phone settings and Cancel. The switch stays off.

**The notification**

| When | Title | Text |
|---|---|---|
| One bill | Internet is due tomorrow | ₱300 |
| Several on one day | 2 bills are due tomorrow | Internet ₱300, Water ₱250 |
| App lock on, or amounts hidden | A bill is due tomorrow | Open Savely to see it |
| The same, several bills | 2 bills are due tomorrow | Open Savely to see it |

- Tapping it opens the Expenses list of the current month. With App lock on, the lock comes first.
- With App lock on or amounts hidden, the notification never shows a label or an amount.

**Rules (detail)**

- 0 days says "is due today", 3 days says "is due in 3 days".
- The day comes from the bill, not only from entries already filled in. A bill due on the 1st is reminded on the last day of the month before, when its entry does not exist yet.
- When the entry of a month exists, use its date and amount. A deleted entry gets no reminder, and neither does a stopped bill.
- Bills on day 29, 30 or 31 are due on the last day of a shorter month, as in version 0.1.1.
- Plan reminders for the next 60 days, so that they still come when Savely is not opened for some weeks. Cancel and plan all of them again when a bill, an entry of a bill, the setting, App lock or the eye changes, after a restore, and when the app starts. The text is fixed at the moment of planning, so switching App lock on must also replace reminders that are already planned.
- A reminder whose time has passed is skipped, not sent late.
- When the user takes the permission away in the phone settings, the switch shows off the next time Settings opens.
- "Delete all data" cancels all reminders.
- **This differs from the backup reminder** of version 0.1.1, which stays a card inside the app.

## 3. Goal target date

**The goal sheet**

- A switch "Reach it by a date" above "I will save". Off at first, and off for all goals that exist now.
- Off: nothing changes. The user types what to save, and Savely tells how long it takes.
- On: "I will save" is replaced by "Target date", and Savely calculates what to save: "Save ₱445 per week". The per day, week or month choice stays and changes the result.
- A date that is today or earlier: "Pick a date after today" in red, and Save is gray.

**The goal card**

| When | First line | Second line |
|---|---|---|
| With a target date | By Apr 30, 2027 | ₱445 per week |
| The date has passed, money is still missing | Target date passed (red) | Edit the goal to pick a new one |
| Goal reached | See “Goal card” below | |

**The calculation**

- What is left, divided by the whole days, weeks or months until the date, rounded up to whole pesos. Example: ₱8,000 left on December 22, until April 30, is 129 days, so 18 weeks: ₱445 per week.
- Less than one whole period left counts as one: all that is left.
- It is calculated again whenever the goal is shown, so it goes up after a missed week and down after extra savings, also after "Move Extra".
- **(detail)** Months are counted from day to day: December 22 to April 30 is 4 months, to April 21 is 3.
- **(detail)** The date starts at the last day of the month, four months from now. The latest is December 31, 2100.
- **(detail)** Keep the typed amount when the switch goes on, so that switching off brings it back.
- **(detail)** On the target date itself the goal counts as passed, in the same way as in the mockup.

### Goal card (approved and built on 2026-12-26)

Pictures 6.1 to 6.3. They replace the goal cards in all older pictures.

**Every goal that is not reached** (and “Price” on the goal’s own screen)

- The price below the name is larger: 26 on a line of 32, weight 700, `ink`. It was 15 in gray. Nothing else changes.

**A reached goal** has a short card. The percent, the bar, “Saved”, “Left” and the green check line are gone.

| Part | How |
|---|---|
| First row | The goal’s name, and a badge “Goal reached” at the top right: green text, 15, weight 600, radius 8, padding 2 by 10, green background at 10% (dark: 18%) |
| Second row | The saved amount (28, weight 700), then “/ ₱10,000” (17, weight 600, gray). The price moves to the next line when both do not fit |
| “View” | On the right of the second row. 34 high, 15, weight 500, gray like the other quiet buttons, touch area 44 high. Only on this card; other goals keep the black pill |
| More than the price | A third row in small gray text: “₱500 more than your goal”. Hidden when the saved amount equals the price |

- On the goal’s own screen “Saved” stands in place of the name, and there is no View or Add button.
- When savings are removed and the goal is no longer reached, the normal card comes back.
- **(detail)** Screen readers hear “₱10,000 saved of ₱10,000”.
- The wording is “more than your goal”, not “extra”, because “Extra” was the word for unspent budget in Wallet.

## Locked screen with PIN (approved and built on 2026-12-26)

Changed on 2026-12-26: both states of this screen are centered between the top and the bottom, and the logo glides up and shrinks to make room for the number pad.

Pictures 7.1 and 7.2. This changes app lock of version 0.1.1, only for unlocking Savely with a PIN when it opens or comes back.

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

## Settings (approved and built on 2026-12-26)

Pictures 8.1 to 8.5. They replace every earlier picture of Settings.

**Group labels** above the cards, 13, weight 600, `soft`: General (Appearance), Security (App lock), Notification (Bill reminders, and “Days before” when on), Files (backup, import and export), Data (Delete all data).

**Security**

- App lock is one row with an arrow and the current value: “Off”, “Fingerprint” or “PIN”. It opens its own page, “App lock”, with a back button.
- The page has a “Fingerprint” switch, a “PIN” switch (icon `assets/icon/pin icon.svg`) and “Change PIN” while PIN is on. Below: “App lock asks for your fingerprint or a PIN when you open Savely.”
- Only one is on at a time. Turning one on turns the other off. A switch moves only after the fingerprint or PIN is confirmed.
- Changing or turning off the lock asks for the current fingerprint or PIN first, as before.
- This replaces the “How do you want to open Savely?” question and its red Cancel.

**Notification**

- The reminder comes around 8:00 AM, not 9:00 AM.
- The note is “Savely reminds you around 8:00 AM when a bill you marked “Every month” is due.” “Works without internet.” is gone.

**Files**

- Rows in this order: Back up, Restore backup, “Import and export” (`swap_vert` icon and an arrow), “Backup reminder” (the switch that was called “Monthly reminder”). The backup note stays below the card.
- “Import and export” opens its own page with a back button: Export CSV, Import CSV, and “CSV files open in Excel. They hold your Wallet entries, not your goals.” Both rows work as before.
- **(detail)** The two new pages open and close like the other pushed pages, and Back goes to Settings.

## Wallet (approved on 2026-12-26, not built yet)

Pictures 9.1 to 9.5. They replace every earlier picture of the Wallet tab. The month bar and the backup card stay.

**Top card**

- The label is “Available balance” (was “Total amount”; approved on 2026-12-27). The eye and the flip icon stay.
- The big number is what is left: Monthly budget plus last month’s savings, minus Savings, minus Expenses. It updates as soon as an entry is saved, edited or deleted. Two decimals; the decimals are 24, `soft`. Below zero it is `red` and starts with a minus.
- “+ Add” is a thinner gray pill, the same as “View” on the goal card: 34 high, 15, weight 500, `ink` on `btn`, a plus icon 18. The touch area is 44 high.
- The pill below the amount shows last month’s savings only: green, an up arrow and “+₱7,400.00”, with no words (screen readers say “Last month’s savings”). Below zero: red, a down arrow and the amount with a minus. Zero: “+₱0.00”. Amounts hidden: gray “₱••••”. It is not a button.
- The pill shows from the second month, when an entry exists before the month shown. It replaces the split bar, the two numbers under it and the Extra and Overspent cards.
- **Open question:** nothing on the Wallet tab opens “Move Extra” now. The architect has not chosen a new place for it, so do not remove the feature without asking. The Move Extra sheet and the home screen widgets still say “Extra”; their wording stays until the architect decides.
- The entry sheet keeps the label “Monthly budget” (not “Budget”).

**Flipped card**

- Title “Breakdown” (was “How Extra adds up”), 17, weight 600, `soft`. The flip icon is 20 on both sides. Monthly budget, “Last month’s savings” (was “Carried over”; “₱7,400.00” with no plus, changed on 2026-12-27), Savings without a minus, Expenses with a minus, then “Available balance” (was “Extra”) or “Overspent”.
- “Last month’s savings” is hidden when no entry exists before the month shown. The number is what it was before: everything left from all earlier months, which can be negative.

**Below**

- Two cards side by side, “Savings” and “Expenses”, each with “This month” and the amount. The card is filled; only the amount is bold, the labels “Savings”, “Expenses” and “This month” are regular (400) and muted (75% opacity, the amount stays 100%); the text is black (`#000`) in light mode and white in dark mode: Savings `#1e8656` (dark `#218559`), Expenses `#d33a2f` (dark `#c4483f`). The Monthly budget and Carried over cards and the “Expenses, See all” card are gone.
- “Recent expenses” with “See all”: the three latest expenses of the month. Each row has an icon, the label, the date (“Today” or “Dec 16”) and the amount with a minus, “−₱300.00”, in `#d33a2f` (dark `#ff6b60`). A tap edits the entry. None: “No expenses yet” (past month: “No expenses”).
- Two decimals on the Wallet screen and on the Expenses list. Entry sheets and other tabs stay as before.

**Color**

- Expenses are `red` (light `#c0362c`, dark `#ff8a80`) everywhere they were yellow: Wallet, Insights bars, lists. The Wallet cards and “Recent expenses” use the colors above instead. The logo and the receipt marker stay yellow.
- **(detail)** The home screen widgets follow the same red. This was not shown to the architect.

## Expense icons and Insights icon (approved on 2026-12-27, not built yet)

Pictures 10.1 to 10.5.

**In the entry sheet, Expense only** (new and edit)

- A card with four round buttons above “Label”, spread evenly, in this order: Bills, Food, Transportation, Medicine. Bills also covers electricity, internet, water and loans, such as for a device (decided on 2026-12-27). No title. Each button is 44 by 44; the chosen one is filled with `ink`. Screen readers hear the name.
- Use `food.svg`, `transportation.svg`, `medicine.svg` and `bills.svg` from `assets/icon/expenses icons/matched/`. All have the same line weight. The files one folder up are the originals.
- A new expense opens with Bills chosen. A tap on another icon changes it; a tap on the chosen icon clears it. Editing an entry shows its own icon, or none.
- The chosen name shows as the “Label” placeholder. When nothing is typed, it is saved as the label.
- To fit, this sheet has a smaller amount (48) and number pad keys 50 high.
- The note “Savely adds it every month, dated the …” under “Every month” is removed. The switch works as before.

**Where the icon shows:** on the rows of “Recent expenses”. An entry without one keeps the receipt icon, or `event_repeat` for a bill.

**(detail)**

- The icon is stored with the entry and is part of the backup. Every month of a bill gets it. CSV files stay as they are, so imported entries have no icon.

**Bottom bar:** Insights uses `assets/icon/insights icon.svg`. Earlier pictures still show the old icon.

## 4. Month comparison

- A new section in Insights, "Compared with November", between the month card and "Expenses by label".
- A large line: "₱3,000 less spent", "₱500 more spent" or "Spent the same". Below it "Days 1–22 of both months" or "Whole months".
- Two bars: this month in yellow, the month before in gray. The longer one fills the track.
- Below a line, the labels with a difference, largest difference first, at most five: "↓ ₱3,000 less" in green, "↑ ₱300 more" in red. The arrow and the word carry the meaning, not only the color.
- **The current month is compared with the same days of last month**, because it is not over. Its total can therefore be lower than Expenses in the month card, which also counts bills later this month. Past months compare whole months.
- Hidden when either month has no expenses in the days that are compared, and for future months.
- With amounts hidden: "Amounts hidden" as the large line, "₱••••" beside empty bars, and no labels.
- **(detail)** Labels in other capitals count as one, and an expense without a label is "No label", as in "Expenses by label".
- **(detail)** A label that is only in one of the two months counts as ₱0 in the other.
- **(detail)** When last month is shorter, all of it counts. On March 30, that is the whole of February.
- **(detail)** Screen readers hear one sentence for each row: "Groceries, ₱300 more".

## 5. Home screen widgets

| Widget | Size | Shows | Tap opens |
|---|---|---|---|
| December | wide | The money bar, Savings, Expenses, Extra | Wallet |
| By week | wide | The graph of Insights, Savings and Expenses for each week | Insights |
| Extra | small | Extra and the month | Wallet |

- Same colors as the app, light and dark, following the phone.
- **With App lock on or amounts hidden:** "₱••••" with a gray bar, and "Amounts hidden" in place of the graph in By week. The widgets never show an amount then.
- Before the first entry: ₱0 with a gray bar, and "Add your first entry to see your weeks here." in By week.
- They always show the current month, whatever month is open in the app.
- **(detail)** When overspent, "Extra" becomes "Overspent" with the negative amount in red, as on Wallet.
- **(detail)** Update all widgets after each change of an entry or a budget, after import, restore and "Delete all data", when App lock or the eye changes, and when the app starts or goes to the background.
- **(detail)** Appearance set to Light or Dark in Savely does not change the widgets. They follow the phone.
- **(detail)** The name of the month is always visible, because after midnight on the 1st a widget still shows the old month until Savely opens.

## 6. Technical findings

Checked on 2026-12-24 in the official documentation, not in code.

**Receipt scan**

- Expo SDK 58 has no text recognition of its own, so this needs another library.
- Google ML Kit reads text on the phone and is free. Use the **bundled** version, `com.google.mlkit:text-recognition`: the model is inside the app. It adds about 4 MB for each processor type. The other version downloads its model through Google Play, which does not fit an offline app.
- **Privacy:** Google states that ML Kit collects usage data, such as phone model, app version and speed, and describes no way to turn that off. `app.json` blocks `android.permission.INTERNET`, so Savely cannot send it. **Keep that permission blocked in release builds**, and check the merged manifest of the finished APK.
- `rn-mlkit-ocr` (MIT) has an Expo plugin with `ocrUseBundled`, which is **off** unless set. Its support for React Native 0.88 and how well it is maintained are not confirmed. The other way is a small module of our own around ML Kit.
- Text recognition also works on the frame only, which gives fewer wrong numbers. Test with real receipts, including faded thermal paper.

**Bill reminders**

- `expo-notifications`, with one local notification for each reminder (`DATE` trigger). It needs an Android channel before it asks for permission. Planned reminders survive a restart of the phone.
- Do not ask for the exact alarm permission. That is why every text says "around 8:00 AM".
- `app.json` also blocks `VIBRATE`. Reminders work with sound only, so leave it blocked.
- Check the merged manifest here too: no push service is needed.

**Widgets**

- `expo-widgets` supports Android once `enableAndroid` is on. It has rows, columns, boxes with a background and rounded corners, text, images and progress bars, but no charts.
- **By week is therefore not confirmed.** Bars could be boxes with a calculated height, or a picture that Savely draws and stores in `widgetsDirectory`.
- The documentation does not say how a tap on an Android widget opens the app, nor whether the font Inter can be used. The font of the phone is fine.
- Only Savely itself can update an Android widget (`updateSnapshot`).
- Try these three points in a small test first. If `expo-widgets` cannot do them, tell the architect the choices before building something else.

## 7. Data

| Record | New |
|---|---|
| Goal | target date, or none |
| Settings | bill reminders on or off, days before |

- The backup file gets a new version number. Backups of 0.1 and 0.1.1 must still restore. Goals from them have no target date.
- **(detail)** After a restore on a phone without the notification permission, bill reminders are off.
- The label at the bottom of Settings is "v0.1.2".

## 8. Not tested yet

The design was tested in a browser only. The camera, the permission windows, the notification and the home screen in the mockup are drawings. Check on a real phone:

- Reading real receipts, and the time it takes.
- Reminders after a restart of the phone, with battery saver on, and with App lock on.
- Widgets in light and dark, at other sizes, and with amounts hidden. After hiding amounts, no old amount may stay on the home screen.
- Large amounts in the December widget, such as ₱9,999,999.99.
- That the finished APK still has no internet permission.

## 9. List of screens

| No. | Screen | What it shows | Pictures |
|---|---|---|---|
| 1.1 | New expense | “Scan receipt” shows while the amount is empty | [light](design/v0.1.2/screens/1-01-light.webp), [dark](design/v0.1.2/screens/1-01-dark.webp) |
| 1.2 | First time | The phone asks for the camera | [light](design/v0.1.2/screens/1-02-light.webp), [dark](design/v0.1.2/screens/1-02-dark.webp) |
| 1.3 | Take the photo | With the total inside the frame | [light](design/v0.1.2/screens/1-03-light.webp), [dark](design/v0.1.2/screens/1-03-dark.webp) |
| 1.4 | Check the amount | The number it read is marked | [light](design/v0.1.2/screens/1-04-light.webp), [dark](design/v0.1.2/screens/1-04-dark.webp) |
| 1.5 | Another number | Pick it when the first one is wrong | [light](design/v0.1.2/screens/1-05-light.webp), [dark](design/v0.1.2/screens/1-05-dark.webp) |
| 1.6 | Filled in | Type the label and save as usual | [light](design/v0.1.2/screens/1-06-light.webp), [dark](design/v0.1.2/screens/1-06-dark.webp) |
| 1.7 | No amount found | Try again, or type it | [light](design/v0.1.2/screens/1-07-light.webp), [dark](design/v0.1.2/screens/1-07-dark.webp) |
| 1.8 | Camera not allowed | Typing always works | [light](design/v0.1.2/screens/1-08-light.webp), [dark](design/v0.1.2/screens/1-08-dark.webp) |
| 2.1 | Settings | “Bill reminders” is off at first | [light](design/v0.1.2/screens/2-01-light.webp), [dark](design/v0.1.2/screens/2-01-dark.webp) |
| 2.2 | Turn it on | The phone asks for permission | [light](design/v0.1.2/screens/2-02-light.webp), [dark](design/v0.1.2/screens/2-02-dark.webp) |
| 2.3 | On | Choose 0, 1 or 3 days before | [light](design/v0.1.2/screens/2-03-light.webp), [dark](design/v0.1.2/screens/2-03-dark.webp) |
| 2.4 | The reminder | Around 8:00 AM (the picture still says 9:00) | [light](design/v0.1.2/screens/2-04-light.webp), [dark](design/v0.1.2/screens/2-04-dark.webp) |
| 2.5 | Two bills | One notification for both | [light](design/v0.1.2/screens/2-05-light.webp), [dark](design/v0.1.2/screens/2-05-dark.webp) |
| 2.6 | After a tap | Savely opens the Expenses list | [light](design/v0.1.2/screens/2-06-light.webp), [dark](design/v0.1.2/screens/2-06-dark.webp) |
| 2.7 | Private | App lock is on, or amounts are hidden | [light](design/v0.1.2/screens/2-07-light.webp), [dark](design/v0.1.2/screens/2-07-dark.webp) |
| 2.8 | Not allowed | How to turn notifications on | [light](design/v0.1.2/screens/2-08-light.webp), [dark](design/v0.1.2/screens/2-08-dark.webp) |
| 3.1 | Edit goal | “Reach it by a date” is off | [light](design/v0.1.2/screens/3-01-light.webp), [dark](design/v0.1.2/screens/3-01-dark.webp) |
| 3.2 | Pick a date | Savely calculates the amount | [light](design/v0.1.2/screens/3-02-light.webp), [dark](design/v0.1.2/screens/3-02-dark.webp) |
| 3.3 | Per month | Day, week or month | [light](design/v0.1.2/screens/3-03-light.webp), [dark](design/v0.1.2/screens/3-03-dark.webp) |
| 3.4 | A past date | Save is gray, with the reason | [light](design/v0.1.2/screens/3-04-light.webp), [dark](design/v0.1.2/screens/3-04-dark.webp) |
| 3.5 | The goal | Shows the date and the amount | [light](design/v0.1.2/screens/3-05-light.webp), [dark](design/v0.1.2/screens/3-05-dark.webp) |
| 3.6 | All goals | With and without a date | [light](design/v0.1.2/screens/3-06-light.webp), [dark](design/v0.1.2/screens/3-06-dark.webp) |
| 3.7 | New goal | The same switch | [light](design/v0.1.2/screens/3-07-light.webp), [dark](design/v0.1.2/screens/3-07-dark.webp) |
| 3.8 | Date passed | Money is still missing | [light](design/v0.1.2/screens/3-08-light.webp), [dark](design/v0.1.2/screens/3-08-dark.webp) |
| 4.1 | Insights | Below the month card | [light](design/v0.1.2/screens/4-01-light.webp), [dark](design/v0.1.2/screens/4-01-dark.webp) |
| 4.2 | This month | Compares the same days of both months | [light](design/v0.1.2/screens/4-02-light.webp), [dark](design/v0.1.2/screens/4-02-dark.webp) |
| 4.3 | A past month | Compares whole months | [light](design/v0.1.2/screens/4-03-light.webp), [dark](design/v0.1.2/screens/4-03-dark.webp) |
| 4.4 | New labels | Not there the month before | [light](design/v0.1.2/screens/4-04-light.webp), [dark](design/v0.1.2/screens/4-04-dark.webp) |
| 4.5 | One large expense | It shows first | [light](design/v0.1.2/screens/4-05-light.webp), [dark](design/v0.1.2/screens/4-05-dark.webp) |
| 4.6 | Amounts hidden | No bars and no labels | [light](design/v0.1.2/screens/4-06-light.webp), [dark](design/v0.1.2/screens/4-06-dark.webp) |
| 5.1 | Three widgets | The month, the weeks and Extra | [light](design/v0.1.2/screens/5-01-light.webp), [dark](design/v0.1.2/screens/5-01-dark.webp) |
| 5.2 | Private | App lock is on, or amounts are hidden | [light](design/v0.1.2/screens/5-02-light.webp), [dark](design/v0.1.2/screens/5-02-dark.webp) |
| 5.3 | No entries yet | Before the first entry | [light](design/v0.1.2/screens/5-03-light.webp), [dark](design/v0.1.2/screens/5-03-dark.webp) |
| 6.1 | Goal tab | A reached goal gets a short card | [light](design/v0.1.2/screens/6-01-light.webp), [dark](design/v0.1.2/screens/6-01-dark.webp) |
| 6.2 | The goal’s own screen | “Saved” in place of the name | [light](design/v0.1.2/screens/6-02-light.webp), [dark](design/v0.1.2/screens/6-02-dark.webp) |
| 6.3 | More than the price | A note says how much more | [light](design/v0.1.2/screens/6-03-light.webp), [dark](design/v0.1.2/screens/6-03-dark.webp) |
| 7.1 | Savely is locked | A “PIN” button and “Forgot PIN?” | [light](design/v0.1.2/screens/7-01-light.webp), [dark](design/v0.1.2/screens/7-01-dark.webp) |
| 7.2 | After tapping PIN | The logo moves up and the number pad comes in | [light](design/v0.1.2/screens/7-02-light.webp), [dark](design/v0.1.2/screens/7-02-dark.webp) |
| 8.1 | Settings | Every group has a label | [light](design/v0.1.2/screens/8-01-light.webp), [dark](design/v0.1.2/screens/8-01-dark.webp) |
| 8.2 | Scrolled down | “Files” holds backup, import and export | [light](design/v0.1.2/screens/8-02-light.webp), [dark](design/v0.1.2/screens/8-02-dark.webp) |
| 8.3 | App lock | Off: two switches | [light](design/v0.1.2/screens/8-03-light.webp), [dark](design/v0.1.2/screens/8-03-dark.webp) |
| 8.4 | PIN on | “Change PIN” appears | [light](design/v0.1.2/screens/8-04-light.webp), [dark](design/v0.1.2/screens/8-04-dark.webp) |
| 8.5 | Import and export | The CSV rows on their own page | [light](design/v0.1.2/screens/8-05-light.webp), [dark](design/v0.1.2/screens/8-05-dark.webp) |
| 9.1 | Wallet | The available balance, last month’s savings, two cards and recent expenses | [light](design/v0.1.2/screens/9-01-light.webp), [dark](design/v0.1.2/screens/9-01-dark.webp) |
| 9.2 | Breakdown | The flipped card | [light](design/v0.1.2/screens/9-02-light.webp), [dark](design/v0.1.2/screens/9-02-dark.webp) |
| 9.3 | First month | No “Last month’s savings” row | [light](design/v0.1.2/screens/9-03-light.webp), [dark](design/v0.1.2/screens/9-03-dark.webp) |
| 9.4 | Overspent | The balance turns red | [light](design/v0.1.2/screens/9-04-light.webp), [dark](design/v0.1.2/screens/9-04-dark.webp) |
| 9.5 | Insights | Expenses are red everywhere | [light](design/v0.1.2/screens/9-05-light.webp), [dark](design/v0.1.2/screens/9-05-dark.webp) |
| 10.1 | New expense | A row of four icons | [light](design/v0.1.2/screens/10-01-light.webp), [dark](design/v0.1.2/screens/10-01-dark.webp) |
| 10.2 | Icon chosen | Its name shows in “Label” | [light](design/v0.1.2/screens/10-02-light.webp), [dark](design/v0.1.2/screens/10-02-dark.webp) |
| 10.3 | Recent expenses | The icon shows on the row | [light](design/v0.1.2/screens/10-03-light.webp), [dark](design/v0.1.2/screens/10-03-dark.webp) |
| 10.4 | Edit a bill | No note under “Every month” | [light](design/v0.1.2/screens/10-04-light.webp), [dark](design/v0.1.2/screens/10-04-dark.webp) |
| 10.5 | Bottom bar | The new Insights icon | [light](design/v0.1.2/screens/10-05-light.webp), [dark](design/v0.1.2/screens/10-05-dark.webp) |

## 10. As built

What differs from the plan above, or was still open in it:

- **Widgets:** `expo-widgets` was tested first and then removed. It can open the app and draw bars, but it cannot divide a row into equal parts, so only the first week and the first number were visible. The architect chose widgets of our own on 2026-12-24. They are Android layouts in `modules/home-widgets`. They fit any size and follow light and dark at once.
- **Receipt scan:** a small module of our own around the bundled ML Kit, in `modules/receipt-reader`. The rules for choosing the amount are in `src/domain/receipt.ts`, with tests. Only words inside the white frame count. The other pills are the largest amounts with two decimals.
- **ML Kit does try to send usage data.** On the emulator Android refused it, because Savely has no internet permission, and the app went on. Never unblock `android.permission.INTERNET` while ML Kit is in the app.
- **Hidden amounts are remembered.** The eye used to go back to visible at every start. Widgets and planned reminders would then show amounts again, so the choice is now stored on the phone. It is not in the backup.
- **A bill without a label** is announced as "A bill".
- **Goal with a target date:** when no amount was ever typed in "I will save", the calculated amount is stored, and it appears there when the switch goes off.
- **Private wins over empty:** with App lock on or amounts hidden, the widgets show "₱••••" also before the first entry.
