# Savely v0.1.2: speed and polish plan

Date: 2026-12-26. Status: **approach A approved by the user on 2026-12-26 and built the same day**. See "Result" at the end. The targets and millisecond values are Claude's proposals.

## Goal

Every part of Savely feels snappy, smooth and seamless, with an iOS experience on Android. This is added to v0.1.2.

## Approach: A (chosen)

| Approach | What it means | Trade-off |
|---|---|---|
| **A. Tune what exists (recommended)** | Keep the current screens and navigation. Measure, then fix slow loading, extra recalculation and animation timing. | Small changes, approved designs stay. |
| B. Switch to Android's native navigation components | Replace the custom screen slide and tab bar. | May run smoother, but the iOS look and gestures would have to be rebuilt or given up. |

## Apple Human Interface Guidelines to follow

The user requires the [HIG](https://developer.apple.com/design/human-interface-guidelines) for smoothness, seamlessness and speed. From its Motion, Launching, Loading and Feedback pages:

| Guideline | Check in Savely |
|---|---|
| Launch instantly | Time to a usable Wallet |
| Launch screen nearly identical to the first screen | No flash between the launch screen and Wallet, light and dark |
| Restore the previous state on restart | Where the app reopens; ask the user before changing this |
| Show something as soon as possible | No blank screen while data is read or a receipt is scanned |
| Keep feedback motion brief and precise | Animation timings in Step 3 |
| Avoid motion on frequent actions | Rolling amounts after every save |
| Let people cancel motion | A tap or swipe works while a sheet, slide or flip is still moving |
| Motion follows the gesture | A sheet or screen leaves the way it came |
| Motion is optional | "Remove animations" is respected; nothing is told by motion alone |
| Explain why something cannot be done | Gray Save buttons and failed actions say why where it is not obvious |

The HIG gives no millisecond values. Apple's fonts and SF Symbols stay unused (not licensed for Android).

## Targets (proposed)

- From tapping the icon to a usable Wallet: under 2 seconds.
- A tap shows a response at once.
- No visible stutter when scrolling, switching tabs or opening a sheet.
- The same targets with 2,000 entries stored.

## Step 1: Measure on a real phone

Use the release APK. Turn on "Profile HWUI rendering" (on screen as bars) in Android's developer options: bars above the green line are slow frames. Note each place that stutters.

For the large-data test, import a CSV with many rows. **Back up first, then restore the backup to remove the test entries.**

## Step 2: Fix, per area

These are suspects from reading the code, not measured problems. Fix only what Step 1 confirms.

| Area | Now | Possible fix |
|---|---|---|
| Opening | All entries and goals are read before the first screen | Show the screen first, or read only what it needs |
| Saving, editing, deleting | All data is read again; all four tabs stay loaded and recalculate | Recalculate only the visible screen |
| Tab bar | Content behind it is blurred | Solid bar if the blur causes stutter |
| Widgets and reminders | Updated from the tab layout | Check that the update does not delay a save |
| Long lists (See all, goal savings, CSV preview) | Standard lists | Tune only if scrolling stutters |

## Step 3: Motion (the user decides, these are approved designs)

| Motion | Now | Proposal |
|---|---|---|
| Bottom sheet | 500 ms | 350 ms |
| Screen slide | 400 ms | 300 ms |
| Rolling amounts, goal bar | 600 ms | 400 ms |
| Wallet card flip, bars | 500 ms | 400 ms |

Taps already dim at once, so press feedback needs no change.

## Step 4: Check every module

| Module | Check |
|---|---|
| Onboarding | Swiping between pages |
| App lock | Time from last PIN digit to the app; fingerprint prompt |
| Wallet | Open, month arrows and picker, card flip, hide amounts, add, edit, delete, swipe back from See all |
| Receipt scan | Camera opening, reading time, confirm screen |
| Goal | Open a goal, add savings, progress bar |
| Insights | Month change, graph taps, scrolling |
| Settings | Light and dark switch, backup, restore, CSV export and import |
| Widgets | Opening the app from a widget |

Light and dark mode, the "remove animations" phone setting, and TalkBack must keep working. Unit tests and the type check must pass.

## Result (2026-12-26)

Measured on the emulator on this PC, not on a phone. A phone is slower, so compare the numbers with each other only.

| What | Before | After |
|---|---|---|
| Launch | Wallet flashed with "₱000,000.00", the logo came back and then faded | The logo fades once, straight into Wallet, in light and dark |
| Work at launch | All data read twice, all tabs drawn twice | Once |
| Changing the month, 2,000 entries, tap to drawn | about 41 ms | about 21 ms |
| Closing a sheet after saving, during which taps do nothing | about 520 ms | about 400 ms |
| Total amount beside "Add" | Last digit cut off, for example in ₱398,312.67 | Fits |

- 2,000 entries cost about 13 ms more for each read than 71 entries. Lists were not changed.
- Hidden tabs now follow after the visible one (`WalletInTab` in `src/state/wallet.tsx`).
- `modules/launch-screen` lets Android remove the launch screen itself.
- All motion values of Step 3 are used. An amount no longer rolls up from zero when a screen first appears.
- Not measured: smoothness of scrolling, sheets and the blurred tab bar. The emulator draws without a graphics chip, so only a phone can show it. The blur was therefore left as it is.
- Open for the user: where the app reopens (now always Wallet), and a gray Save in the goal sheet that does not say what is missing.
