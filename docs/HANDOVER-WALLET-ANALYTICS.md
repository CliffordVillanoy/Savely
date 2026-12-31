# Savely · Wallet analytics and test APK

Approved by the architect for implementation. Open the [interactive walkthrough](design/wallet-analytics.html) and use the screen selector and Dark switch. The mockup uses sample amounts and dates. Use the selected Wallet month and actual local data in the app.

This update supersedes overlapping visuals in [Wallet priorities](HANDOVER-WALLET-PRIORITIES.md). Keep the other approved features, including Undo, purchase preview, suggestions and [Wallet and Dues integration](HANDOVER-DUES.md). The architect requests a test APK after development.

## Wallet

- Use **Available Balance** and **Recent Expenses**. Keep the existing month navigation, balance privacy control and five tabs.
- Make the entire green Savings and red Expenses cards tappable. Keep the small chevrons and open the corresponding analytics within Wallet. Back returns to the originating month. Keep Insights separate.
- Keep the payday header and countdown. Center **Monthly spending** and **After dues** in equal columns with a muted center divider. Monthly spending matches the posted Expenses total, including only paid dues. It replaces the daily figure on this card. Preserve the daily calculation in the payday breakdown. Keep the existing rules for skipped setup, month-end planning and shortfalls.
- Show each recent expense in its own rounded pill, about 68 logical units tall with a 6-unit gap. No divider between pills. Retain icon, name, date, right-aligned signed amount and See all. Elsewhere in this flow, use the theme separator at 55% opacity.
- Use the existing SVGs from `assets/icon/expenses icons/matched/` for categories and transactions. Use the specific expense icon when available, such as Electricity for the entry and Bills for the group. Use `assets/icon/hide icon.svg` when visible and `assets/icon/unhide icon.svg` when hidden.

## Expenses and Savings

1. Show This month, Last month and This year with one selected period. Show the covered dates, total and smaller centavos. Compare the current month through today with the corresponding prior-month dates only from month two onwards. Omit a percentage comparison when there is no valid baseline.
2. Group monthly charts into days 1–7, 8–14, 15–21, 22–28 and remaining days as applicable. Stop at today for the current month. Use calendar quarters for the year. Show actual amounts above solid red expense or green savings bars. No gradients, patterns or underlines.
3. Tap a bar to filter the breakdown to that interval. Bold the selected date and dim other bars. Tap again or choose Full period to clear. Keep the period total distinct from the filtered breakdown.
4. Show expense categories or savings goals, with Other savings for unassigned contributions. Count each entry once. Display shares and amounts. Open the matching entries from a category or goal. See all opens the complete list for the period. Keep totals consistent across Wallet, charts and lists.
5. Use a yellow nudge with the leading label and percentage bold. Examples are “**Bills** make up **75%** of your spending.” and “**Emergency fund** accounts for **60%** of your savings.” Hide the nudge during interval selection or when there is no activity. Use the empty state when no entries exist.

## Privacy

Mask all monetary values as **₱••••**, including drill-downs and accessible labels. Remove bars and their value labels while preserving the chart container, height, heading, dates, selectors, percentages, comparisons, categories, goals and yellow nudge. Keep the existing eye toggle in the header. No extra eye illustration or separate hidden-state card.

Center **Chart hidden** and the green text action **Show chart and amounts** inside the chart. Either that action or the eye restores the chart and amounts without changing the period or selected interval. Preserve visibility when navigating between Wallet, analytics and entries.

## Walkthrough and acceptance

| Pairs | Check |
|---|---|
| 1–3 | Card navigation and weekly analytics |
| 4–5 | Filtered and complete lists |
| 6–7 | First month and empty states |
| 8–9 | Hidden charts and Wallet visibility |
| 10–12 | Last month, year and selected week |
| 13–14 | Previous vs proposed. Implement the proposed side only |
| 15–16 | Visible vs hidden for each analytics screen |

Verify in both themes, on narrow screens and with larger text. Test privacy through navigation, zero totals, partial weeks and month boundaries. For the sample, ₱1,200 of ₱1,600 is 75% and ₱600 of ₱1,000 is 60%. Check that paying and undoing a due updates analytics exactly once. Run project checks and report any gaps.

## Delivery

After implementation and verification, build an installable Android **APK** for the architect to test. Follow the project signing and version conventions. Verify the artifact, then return the APK path or download link, version, build number, checks performed and remaining device tests. Report any build blocker explicitly. No store submission or production release.
