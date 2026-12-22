<p align="center">
  <img src="docs/design/app-icon/play-store-512.png" width="112" alt="Savely app icon">
</p>

<h1 align="center">Savely</h1>

<p align="center">An offline personal finance app for Android. Track your monthly budget, expenses and savings, and reach your savings goals.</p>

<p align="center">
  <img src="docs/design/screens/3-01-wallet.webp" width="24%" alt="Wallet with the month's budget, savings and expenses">
  <img src="docs/design/screens/5-03-goals.webp" width="24%" alt="Goals with their progress">
  <img src="docs/design/screens/6-01-overview.webp" width="24%" alt="Overview with a graph by week and a table of the year">
  <img src="docs/design/screens/8-02-dark-wallet.webp" width="24%" alt="Wallet in dark mode">
</p>

<p align="center"><sub>Pictures from the design. The app may differ in small details.</sub></p>

## Features

- **Wallet:** budget, savings and expenses for each month. What is left carries over to the next month.
- **Goal:** up to 5 savings goals, with the progress and the time left.
- **Overview:** savings and expenses by week, and for the whole year.
- **Private:** no login and no account. Your data stays on your phone.
- **Backup:** save everything to one file and restore it later. The file is not encrypted, so keep it somewhere safe.
- **Hide amounts** with one tap, and choose light or dark mode.

Amounts are in Philippine pesos (₱).

## Status

Version 0.1, an early test version for Android. It is not on Google Play yet.

## Run it

You need [Node.js](https://nodejs.org) (developed with version 26) and the [Expo Go](https://expo.dev/go) app on an Android phone.

```bash
npm ci
npm start
```

Scan the code in the terminal with Expo Go. The phone and the computer must be on the same network.

| Command | What it does |
|---|---|
| `npm start` | Starts the development server |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |

## How it is built

React Native and Expo (SDK 58), TypeScript, and SQLite on the phone.

| Folder | What is in it |
|---|---|
| `src/domain` | Rules and calculations, without any React or database code |
| `src/data` | Saving and reading: SQLite and backup files |
| `src/state` | What the screens share |
| `src/ui` | Shared parts, such as sheets, buttons and colors |
| `src/features` | The screens |
| `src/app` | Routes |

The rules, texts and design are in the [UI/UX handover](docs/HANDOVER-UIUX.md).
