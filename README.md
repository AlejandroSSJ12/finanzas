# Finanzas

A personal mobile app to keep track of my payments: credit cards, installment purchases, loans, debts, and how much money is left over each pay period.

Built with Expo (React Native + TypeScript) for Android. Everything lives on the phone; there is no server and no accounts. The UI is in Spanish.

## Features

- **Credit cards**: each card has its statement closing day and payment due day. Purchases are assigned to the right statement automatically, and the app works out which month each installment is due.
  - One-time or interest-free installment purchases (MSI), entered as new (by date) or already in progress (by installments left).
  - **Recurring charges** with no end date (internet, gym, streaming) on a fixed charge day.
  - **Variable charges** (highway tolls): a fixed amount is set aside every pay period.
  - Cards owned by someone else (e.g. a family member): what I owe on them counts toward what I owe that person.
- **Loans** (car, personal loans): fixed monthly payment and due day, with progress, months left, and payoff date. Payments of a different amount can be recorded; anything extra lowers the balance and shortens the term.
- **Personal debts**: amount, payments made, and an optional fixed payment per pay period.
- **Pay periods**: I get paid twice a month (on the 15th and on the last day of the month). The summary shows the current and next pay period with income, everything to set aside, and what is left over.
  - Anything due from the 15th to the end of the month comes out of the 15th paycheck; anything due from the 1st to the 14th comes out of the previous month's end-of-month paycheck.
  - Cards and loans can be set to split their payment in half across the two pay periods before the due date.
- **Monthly view**: 12-month projection of card and loan payments, plus estimated money left each month.
- **List**: everything I owe in one place, sortable by payoff date, balance, or monthly payment.
- **Mark as paid / undo** per card and per loan.
- **Backup**: export and import all data as JSON text (Settings).

## Project structure

```
App.tsx              tab navigation
src/types.ts         data model
src/logic.ts         calculations: statements, installments, pay periods, projection
src/store.tsx        global state + AsyncStorage persistence
src/forms.tsx        forms (card, purchase, loan, fixed expense, debt, payment)
src/ui.tsx           shared components and theme
src/screens/         Summary, List, Cards, Monthly, Debts, Settings
```

## Development

```bash
npm install
npx expo start        # open with Expo Go on the phone
npx tsc --noEmit      # typecheck
npx expo lint         # lint
```

## Building the APK

Builds run in the cloud with EAS. The `preview` profile in `eas.json` produces an installable `.apk`:

```bash
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, EAS gives a download link for the APK. To update the app, install the new APK over the old one. **Do not uninstall first**, because that deletes the data.

## Data

Data is stored only on the phone (AsyncStorage). This repo contains no financial information. Export a backup from Settings now and then so nothing gets lost.
