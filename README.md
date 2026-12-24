<p align="center">
  <img src="docs/design/app-icon/play-store-512.png" width="112" alt="Savely app icon">
</p>

<h1 align="center">Savely</h1>

<p align="center">An offline personal finance app. Track your monthly budget, expenses and savings, and reach your savings goals.</p>

## Features

- **Wallet:** budget, savings and expenses for each month. What is left carries over to the next month, or moves to a goal.
- **Bills:** expenses that Savely adds every month.
- **Goal:** up to 5 savings goals, with the progress and the time left.
- **Insights:** savings and expenses by week, by label, and for the whole year.
- **Private:** no login and no account. Your data stays on your phone. App lock opens Savely with a fingerprint or a PIN.
- **Backup:** save everything to one file and restore it later. The file is not encrypted, so keep it somewhere safe.
- **CSV:** export your entries to Excel, and import them from a CSV file.
- **Hide amounts** with one tap, and choose light or dark mode.

## Status

Version 0.1.1, an early test version. It is not on Google Play yet.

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
| `src/data` | Saving and reading: SQLite, files and the phone's lock |
| `src/state` | What the screens share |
| `src/ui` | Shared parts, such as sheets, buttons and colors |
| `src/features` | The screens |
| `src/app` | Routes |

The rules, texts and design are in the [UI/UX handover](docs/HANDOVER-UIUX.md).
