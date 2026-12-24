# Savely 0.1.1: UI/UX handover

Date: 2026-12-23. From: UI/UX chat. To: the coding chat.

Six new features on top of version 0.1. The architect approved 59 screens on 2026-12-23, and new PIN screens on 2026-12-24.

**Built on 2026-12-24**, as described here, with three differences:

- **Older Excel files:** Import CSV also reads files with the old Windows letters (Windows-1252), so that ñ stays ñ.
- **Screenshots:** while App lock is on, Android blocks screenshots of Savely. This is also what hides amounts in the list of recent apps. The note below App lock says so.
- **Editing moved money** has the same limits as moving it: no more than Extra, and no more than the goal needs.

## Start here

1. Read [HANDOVER-UIUX.md](HANDOVER-UIUX.md) first. All its rules still apply: colors, text, spacing, motion, amounts. This file lists only what is new or different.
2. Look through [design/v0.1.1/screens.html](design/v0.1.1/screens.html): all 60 screens, light and dark.
3. Tap through [design/v0.1.1/mockup.html](design/v0.1.1/mockup.html) with internet on. The menus below the left phone choose which error to show. The right phone starts locked, with PIN 1234.

Rules marked **(detail)** were not shown to the architect as a picture or a question. They are Claude's proposals. Build them this way, and list them when you report, so that the architect can change them.

The features do not depend on each other, except that all of them touch the backup file (section 7).

## 1. Recurring bills

**Screens**

- The entry sheet gets a switch, "Every month", below Date. Only for expenses. It is off for a new expense.
- When it is on, a note below says: "Savely adds it every month, dated the 22nd. You can change any month."
- In the Expenses list, a small `event_repeat` icon follows the label of a bill. Screen readers hear "every month".

**Adding bills**

- At the start of a month, Savely adds one expense for each bill, with the bill's amount, label and day. Extra therefore counts the bill from the first day of the month, before it is due.
- **(detail)** The app does this when it opens, and when the month changes while it is open. If it was closed for several months, it fills in every missed month up to the current one. It never fills in a future month.
- **(detail)** Day 29, 30 or 31 becomes the last day of a shorter month. The bill keeps its own day for the next months.
- **(detail)** Remember per bill the last month that was filled in, so that a month the user deleted does not come back.

**Changing a bill**

| What the user does | What happens |
|---|---|
| Changes amount, label or date, then Save | Asks "Which months should change?" with "Only December", "December and later" and Cancel |
| "Only December" | Changes this one entry. The bill itself keeps its old amount |
| "December and later" | Changes this entry, the entries of this bill after it, and the bill itself |
| Turns "Every month" off, then Save | No question. The bill stops. Entries already there stay, without the icon |
| Turns "Every month" on for an existing expense | It becomes a bill from that month on |
| Delete expense | Asks "Are you sure? “Internet” is filled in every month. You can’t undo this." with "Delete only December", "Delete and stop the bill" (both red) and Cancel |
| "Delete and stop the bill" | Deletes this entry and later ones of this bill, and stops the bill. Earlier ones stay, without the icon |

## 2. Backup reminder

- A card on Wallet, between the month bar and the Total amount card: "Back up your data", "Last: Nov 20, 2026" or "No backup yet", a black "Back up" pill and a gray ×.
- It shows when the last backup is 30 days old or older. Without any backup, it shows 30 days after the date of the first entry.
- It shows only for the current month, and not when the app is empty.
- "Back up" does the same as Back up in Settings. The card goes away once the file is saved. If the user closes Android's save screen, the card stays.
- × hides the card for 7 days.
- Settings gets a "Monthly reminder" switch (`notifications` icon) below Restore backup. It is on at first.
- This is a card inside the app, not a phone notification. Do not ask for the notification permission.

## 3. Move Extra to a goal

**This changes a rule of version 0.1.** Goal savings stay separate from Wallet, except money that is moved from Extra. The architect approved this.

**The button**

- The goal icon at the top right of the Extra card, 22 wide in a touch area of 44.
- It shows only for the current month, when Extra is more than ₱0 and at least one goal is not reached yet.

**The sheet "Move Extra"**

- Amount, a line of text, the goals that are not reached yet, and the number pad. The first goal is chosen.
- The amount is filled in: all of Extra, or what the goal still needs if that is less. The first digit typed replaces it. Choosing another goal fills it in again, unless the user has typed.
- The line says "₱6,800 Extra stays in Wallet". When the amount is too high, it is red: "New phone needs only ₱8,000" or "You have ₱14,800 Extra". "Move" is then gray.
- Closing asks "Discard this amount?" only when the user has typed.

**What "Move" does**

- It adds the amount to the goal, dated today, and adds a Savings entry with the same amount and date to Wallet. Extra goes down and Savings goes up.
- Total amount does not change.
- The Savings list shows the goal's name and a small goal icon. The goal's list shows the date followed by "· Extra" in gray.

**Afterwards**

- The two records stay linked. Changing the amount or date of one changes the other.
- Deleting one deletes both. It asks: "Are you sure? ₱5,000 will leave “Emergency fund” and go back to Extra."
- **(detail)** When the goal gets a new name, the Wallet row shows the new name.
- **(detail)** When the goal is deleted, the Savings entry stays in Wallet with the goal's name and without the icon. Deleting that entry later asks: "₱5,000 will go back to Extra."

## 4. App lock

**Settings**

- "App lock" (`lock` icon) below Appearance, off at first. The note below the card: "App lock asks for your fingerprint or a PIN when you open Savely."
- Turning it on asks "How do you want to open Savely?" with "Fingerprint", "PIN" and **a red Cancel**. The red Cancel is the architect's choice for this question only. In all other questions Cancel stays black or white.
- When on, "Open with" appears (`key` icon) with a switch: Fingerprint, PIN. With PIN there is also a "Change PIN" row (`password` icon).
- Turning it off, changing "Open with" and changing the PIN all ask for the current fingerprint or PIN first.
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

**PIN screen (new, 2026-12-24)**

- A lock replaces the Savely mark on every screen where a PIN is typed. One color: `ink`, with the keyhole in `bg`. No green or yellow. The drawing is the `.padlock` SVG in the mockup, 112 × 124.
- The screen behind Android's fingerprint window keeps the Savely mark.
- Tapping the lock opens nothing. It is a nudge: the lock wiggles, the four circles hop one after the other, and "Tap the numbers to enter your PIN" shows in gray below them until the first digit. During the 30 seconds of waiting it does nothing.
- The delete key is hidden while no digit is typed. It shows from the first digit and hides again when the last one is deleted. Its place stays empty, so the other keys do not move. This is only for the PIN, not for the number pad for amounts.
- **(detail)** With "Remove animations" on, only the text shows. Screen readers hear the lock as a button: "Locked. Show how to open".

**Incorrect PIN (new, 2026-12-24)**

- The four circles turn red and shake, and a modal opens in the center of the screen: "You entered an incorrect PIN." and below it "For safety, please enter the correct PIN."
- Two buttons side by side: "Reset PIN" on the left is the main button (`ink`), "Retry" on the right is gray.
- "Retry" closes the modal and empties the circles. **(detail)** The back button does the same, a tap beside the modal does nothing.
- "Reset PIN" does the same as "Forgot PIN?": the phone's own fingerprint or lock first, then a new PIN. No data is lost. "Forgot PIN?" stays on the lock screen.
- **(detail)** The modal also opens when the PIN is asked in Settings. After "Reset PIN" there, the user is back in Settings with the new PIN, and the lock stays on.
- When the two PINs differ while choosing one, there is no modal. That text stays as it was.

**When it locks (detail)**

- Every time the app starts, and when the user comes back after 1 minute or more.
- Not while Android's own save or file screen is open for a backup or CSV file.
- The list of recent apps must not show amounts while the lock is on.

**Safety (detail)**

- Never store the PIN itself. Store a salted hash in the phone's secure storage, together with the number of wrong tries.
- The PIN and the lock setting are not part of the backup file. Restore and Delete all data do not change the lock.
- The lock keeps people out of the app. It does not encrypt the data, and backup and CSV files are not locked.

**For coding:** in Expo SDK 58, `expo-local-authentication` shows the window, and `getEnrolledLevelAsync()` tells whether the phone has a fingerprint or only a PIN. Its documentation does not clearly confirm the fallback to the phone's PIN on Android, so test that on a real phone first.

## 5. Spending by label

- A new section in Insights, "Expenses by label", between the month card and "Whole year 2026".
- One row per label: name, share in gray, amount, and a yellow bar 8 high on the gray track. The full track is all expenses of the month.
- Largest amount first. At most six rows: with more than six labels, the five largest and then "Other (3)".
- The same label in other capitals counts as one. An expense without a label shows as "No label".
- Shares are rounded to whole percents and can add up to 99 or 101. Less than half a percent shows "<1%".
- It always shows the whole month, also when a week is tapped in the graph.
- Amounts hidden: "₱••••", without bars and shares.
- A month without expenses has no such section.

## 6. Export and import CSV

**Settings**

- A new card below the backup note: "Export CSV" (`upload` icon) and "Import CSV" (`download` icon). The note below it: "CSV files open in Excel. They hold your Wallet entries, not your goals."
- **(detail)** Export CSV is gray when there are no entries.

**The file**

| Date | Type | Label | Amount |
|---|---|---|---|
| 2026-12-10 | Expense | Electricity | 500.00 |

- All entries, oldest first. Types: Expense, Savings, Monthly budget. Bills and moved money are ordinary rows.
- **(detail)** Name: `savely-2026-12-22.csv`. UTF-8 with a byte order mark, so that Excel shows letters like ñ correctly.
- **(detail)** A label that starts with `=`, `+`, `-` or `@` gets a `'` in front, so that Excel does not run it as a formula. Import removes it again.

**Export:** Android's save screen, then "Saved" beside the row. If saving fails: "The file wasn’t saved. Your data is safe. Check the free space on your phone." with Try again and Cancel.

**Import:** Android's file picker, then a check of the whole file, then the sheet "Import CSV".

- The sheet shows the file name, "18 of 25 rows will be added" or "All 18 rows will be added", and the totals of Monthly budget, Savings and Expenses.
- Rows with a problem are listed under "4 rows can’t be added", with the row number as in Excel and the reason (see "Invalid contents"). A long list scrolls inside the sheet, at most 300 high. The rest of the sheet stays in place.
- The note says how many rows are already in Savely.
- "Import" adds the good rows. It never replaces or deletes anything. Then Wallet opens the newest month that was added.
- Everything is added or nothing is.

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

## 7. Data

| Record | New |
|---|---|
| Bill | label, amount, day, last month filled in, stopped or not |
| Entry | the bill it belongs to, or the goal saving it is linked to |
| Goal saving | the Wallet entry it is linked to |
| Settings | monthly reminder on or off, date the reminder was hidden, app lock and how it opens |

- The backup file needs a new version number, with bills and links included. Restoring a version 0.1 backup must keep working.
- Version 0.1 checks the version number, so it rejects a 0.1.1 backup with "This file can’t be restored." That is fine.
- The label at the bottom of Settings is "v0.1.1".
- The sample data in the mockup splits December's Electricity (₱800) into Electricity ₱500 and Internet ₱300. All totals in section 2 of the first handover stay the same.

## 8. Not tested yet

The design was tested in a browser only. Check on a real phone:

- The fingerprint window with its fallback to the phone's PIN, also on a phone without a fingerprint.
- The lock after switching apps, and the picture in the list of recent apps.
- A file saved by Excel, also with letters like ñ and with dates in the local format.
- Settings now scrolls: nothing may hide behind the tab bar.
- TalkBack on the PIN screen: it reads how many digits are filled in, never the digits themselves.

## 9. List of screens

| No. | Screen | What it shows | Pictures |
|---|---|---|---|
| 1.1 | New expense | “Every month” is off | [light](design/v0.1.1/screens/1-01-light.webp), [dark](design/v0.1.1/screens/1-01-dark.webp) |
| 1.2 | Make it a bill | Turn on “Every month” | [light](design/v0.1.1/screens/1-02-light.webp), [dark](design/v0.1.1/screens/1-02-dark.webp) |
| 1.3 | Expenses | A calendar icon marks each bill | [light](design/v0.1.1/screens/1-03-light.webp), [dark](design/v0.1.1/screens/1-03-dark.webp) |
| 1.4 | Edit a bill | The same sheet, with the switch on | [light](design/v0.1.1/screens/1-04-light.webp), [dark](design/v0.1.1/screens/1-04-dark.webp) |
| 1.5 | After a change | Which months should change? | [light](design/v0.1.1/screens/1-05-light.webp), [dark](design/v0.1.1/screens/1-05-dark.webp) |
| 1.6 | Stop a bill | Turn the switch off. December stays | [light](design/v0.1.1/screens/1-06-light.webp), [dark](design/v0.1.1/screens/1-06-dark.webp) |
| 1.7 | Delete a bill | One month, or stop the bill | [light](design/v0.1.1/screens/1-07-light.webp), [dark](design/v0.1.1/screens/1-07-dark.webp) |
| 2.1 | 30 days without a backup | A card on top of Wallet | [light](design/v0.1.1/screens/2-01-light.webp), [dark](design/v0.1.1/screens/2-01-dark.webp) |
| 2.2 | Never backed up | 30 days after the first entry | [light](design/v0.1.1/screens/2-02-light.webp), [dark](design/v0.1.1/screens/2-02-dark.webp) |
| 2.3 | After a backup | The card is gone. × hides it for a week | [light](design/v0.1.1/screens/2-03-light.webp), [dark](design/v0.1.1/screens/2-03-dark.webp) |
| 2.4 | Settings | “Monthly reminder” is on at first | [light](design/v0.1.1/screens/2-04-light.webp), [dark](design/v0.1.1/screens/2-04-dark.webp) |
| 2.5 | Reminder off | No more cards on Wallet | [light](design/v0.1.1/screens/2-05-light.webp), [dark](design/v0.1.1/screens/2-05-dark.webp) |
| 3.1 | Wallet | Tap the goal icon on the Extra card | [light](design/v0.1.1/screens/3-01-light.webp), [dark](design/v0.1.1/screens/3-01-dark.webp) |
| 3.2 | Move Extra | Filled in: as much as the goal needs | [light](design/v0.1.1/screens/3-02-light.webp), [dark](design/v0.1.1/screens/3-02-dark.webp) |
| 3.3 | Too much | Move is gray, with the reason | [light](design/v0.1.1/screens/3-03-light.webp), [dark](design/v0.1.1/screens/3-03-dark.webp) |
| 3.4 | Cancel | Asks only after you changed the amount | [light](design/v0.1.1/screens/3-04-light.webp), [dark](design/v0.1.1/screens/3-04-dark.webp) |
| 3.5 | Another goal | Pick a goal, type an amount | [light](design/v0.1.1/screens/3-05-light.webp), [dark](design/v0.1.1/screens/3-05-dark.webp) |
| 3.6 | After moving | Extra goes down, Savings goes up | [light](design/v0.1.1/screens/3-06-light.webp), [dark](design/v0.1.1/screens/3-06-dark.webp) |
| 3.7 | Savings list | Shows the goal and its icon | [light](design/v0.1.1/screens/3-07-light.webp), [dark](design/v0.1.1/screens/3-07-dark.webp) |
| 3.8 | Delete it | The money goes back to Extra | [light](design/v0.1.1/screens/3-08-light.webp), [dark](design/v0.1.1/screens/3-08-dark.webp) |
| 3.9 | The goal | The same amount, marked “Extra” | [light](design/v0.1.1/screens/3-09-light.webp), [dark](design/v0.1.1/screens/3-09-dark.webp) |
| 3.10 | Goal reached | After moving all that was needed | [light](design/v0.1.1/screens/3-10-light.webp), [dark](design/v0.1.1/screens/3-10-dark.webp) |
| 4.1 | App lock off | In Settings, under Appearance | [light](design/v0.1.1/screens/4-01-light.webp), [dark](design/v0.1.1/screens/4-01-dark.webp) |
| 4.2 | Turn it on | Fingerprint, PIN or a red Cancel | [light](design/v0.1.1/screens/4-02-light.webp), [dark](design/v0.1.1/screens/4-02-dark.webp) |
| 4.3 | Fingerprint | Confirm it once | [light](design/v0.1.1/screens/4-03-light.webp), [dark](design/v0.1.1/screens/4-03-dark.webp) |
| 4.4 | On, with fingerprint | Switch to PIN at any time | [light](design/v0.1.1/screens/4-04-light.webp), [dark](design/v0.1.1/screens/4-04-dark.webp) |
| 4.5 | Choose a PIN | The delete key shows once there is a digit | [light](design/v0.1.1/screens/4-05-light.webp), [dark](design/v0.1.1/screens/4-05-dark.webp) |
| 4.6 | Repeat the PIN | Against typing mistakes | [light](design/v0.1.1/screens/4-06-light.webp), [dark](design/v0.1.1/screens/4-06-dark.webp) |
| 4.7 | PINs differ | Start again | [light](design/v0.1.1/screens/4-07-light.webp), [dark](design/v0.1.1/screens/4-07-dark.webp) |
| 4.8 | On, with PIN | “Change PIN” appears | [light](design/v0.1.1/screens/4-08-light.webp), [dark](design/v0.1.1/screens/4-08-dark.webp) |
| 4.9 | Change PIN | Asks for the current PIN first | [light](design/v0.1.1/screens/4-09-light.webp), [dark](design/v0.1.1/screens/4-09-dark.webp) |
| 4.10 | Turn it off | Also needs the PIN | [light](design/v0.1.1/screens/4-10-light.webp), [dark](design/v0.1.1/screens/4-10-dark.webp) |
| 4.11 | No fingerprint | When the phone has none saved | [light](design/v0.1.1/screens/4-11-light.webp), [dark](design/v0.1.1/screens/4-11-dark.webp) |
| 4.12 | Open with fingerprint | Android shows its own window | [light](design/v0.1.1/screens/4-12-light.webp), [dark](design/v0.1.1/screens/4-12-dark.webp) |
| 4.13 | Window closed | “Unlock” opens it again | [light](design/v0.1.1/screens/4-13-light.webp), [dark](design/v0.1.1/screens/4-13-dark.webp) |
| 4.14 | Open with PIN | Every time Savely opens | [light](design/v0.1.1/screens/4-14-light.webp), [dark](design/v0.1.1/screens/4-14-dark.webp) |
| 4.15 | Incorrect PIN | Red circles. Reset PIN is the main button | [light](design/v0.1.1/screens/4-15-light.webp), [dark](design/v0.1.1/screens/4-15-dark.webp) |
| 4.16 | 5 wrong tries | Wait 30 seconds | [light](design/v0.1.1/screens/4-16-light.webp), [dark](design/v0.1.1/screens/4-16-dark.webp) |
| 4.17 | Forgot PIN? | The phone’s own lock confirms it’s you | [light](design/v0.1.1/screens/4-17-light.webp), [dark](design/v0.1.1/screens/4-17-dark.webp) |
| 4.18 | Tap the lock | A nudge to type the PIN | [light](design/v0.1.1/screens/4-18-light.webp), [dark](design/v0.1.1/screens/4-18-dark.webp) |
| 5.1 | Insights | Below the graph | [light](design/v0.1.1/screens/5-01-light.webp), [dark](design/v0.1.1/screens/5-01-dark.webp) |
| 5.2 | Expenses by label | Largest first, with its share | [light](design/v0.1.1/screens/5-02-light.webp), [dark](design/v0.1.1/screens/5-02-dark.webp) |
| 5.3 | Many labels | The five largest, then Other | [light](design/v0.1.1/screens/5-03-light.webp), [dark](design/v0.1.1/screens/5-03-dark.webp) |
| 5.4 | Amounts hidden | No bars and no shares | [light](design/v0.1.1/screens/5-04-light.webp), [dark](design/v0.1.1/screens/5-04-dark.webp) |
| 5.5 | Empty month | No list | [light](design/v0.1.1/screens/5-05-light.webp), [dark](design/v0.1.1/screens/5-05-dark.webp) |
| 6.1 | Settings | Export CSV and Import CSV | [light](design/v0.1.1/screens/6-01-light.webp), [dark](design/v0.1.1/screens/6-01-dark.webp) |
| 6.2 | Exported | Shows “Saved” | [light](design/v0.1.1/screens/6-02-light.webp), [dark](design/v0.1.1/screens/6-02-dark.webp) |
| 6.3 | Import a good file | Check the totals first | [light](design/v0.1.1/screens/6-03-light.webp), [dark](design/v0.1.1/screens/6-03-dark.webp) |
| 6.4 | Some bad rows | Which rows, and why | [light](design/v0.1.1/screens/6-04-light.webp), [dark](design/v0.1.1/screens/6-04-dark.webp) |
| 6.5 | Many bad rows | The list scrolls. Good rows can still be added | [light](design/v0.1.1/screens/6-05-light.webp), [dark](design/v0.1.1/screens/6-05-dark.webp) |
| 6.6 | Only bad rows | Nothing can be added, so Import is gray | [light](design/v0.1.1/screens/6-06-light.webp), [dark](design/v0.1.1/screens/6-06-dark.webp) |
| 6.7 | Unclear dates | Asks once for the whole file | [light](design/v0.1.1/screens/6-07-light.webp), [dark](design/v0.1.1/screens/6-07-dark.webp) |
| 6.8 | Not a CSV file | Says how to make one | [light](design/v0.1.1/screens/6-08-light.webp), [dark](design/v0.1.1/screens/6-08-dark.webp) |
| 6.9 | Other contents | For example, a list of contacts | [light](design/v0.1.1/screens/6-09-light.webp), [dark](design/v0.1.1/screens/6-09-dark.webp) |
| 6.10 | Missing column | Says which one | [light](design/v0.1.1/screens/6-10-light.webp), [dark](design/v0.1.1/screens/6-10-dark.webp) |
| 6.11 | No rows | Empty, or only the column names | [light](design/v0.1.1/screens/6-11-light.webp), [dark](design/v0.1.1/screens/6-11-dark.webp) |
| 6.12 | Nothing new | Rows are never added twice | [light](design/v0.1.1/screens/6-12-light.webp), [dark](design/v0.1.1/screens/6-12-dark.webp) |
| 6.13 | Import fails | All or nothing is added | [light](design/v0.1.1/screens/6-13-light.webp), [dark](design/v0.1.1/screens/6-13-dark.webp) |
| 6.14 | After importing | Wallet opens the newest new month | [light](design/v0.1.1/screens/6-14-light.webp), [dark](design/v0.1.1/screens/6-14-dark.webp) |
| 6.15 | Export fails | For example, when the phone is full | [light](design/v0.1.1/screens/6-15-light.webp), [dark](design/v0.1.1/screens/6-15-dark.webp) |
