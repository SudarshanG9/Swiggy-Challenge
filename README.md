# Pocket Plate — Budget Mode & Group Intelligence

An unofficial mobile-first food-ordering and group dining concept, using a warm orange and mint visual language inspired by food delivery apps, with distinct branding. All catalog data, taxes, fees, discounts, payments and reservations are illustrative. Nothing is sent to a live Swiggy service.

## Run locally (no deployment)

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually `http://127.0.0.1:5173`.

**Offline preview without a listening server:**

```sh
npm run preview:offline
```

Open `dist/local-preview.html` directly in your browser. The generated preview is standalone, including bundled application code, the table-solver worker and locally generated imagery.

## Features

- Budget Mode: a weekly/monthly discretionary delivery budget and Simple, Medium or High price preference; actual spend and remaining balance are tracked without fixed order counts.
- Catalog-driven delivery optimization: enumerate individually orderable mains/rice, menu combos and optional combinations; calculate all-in prices in integer paise, rank options within remaining balance and explicit requested limits, and update price bands from the current affordable catalog. Independent meal-time filters apply to every dish.
- Constraint assistant: deterministic parser, removable filters and pre-filled group table plans.
- Mock checkout: cart, fee breakdown, budget impact, idempotent simulated order, live ledger update.
- Dineout: restaurant details, sample menus, independent mock table booking and optional Table Budget planning.
- Table Budget: diet and group coverage rules, three scoring profiles (up to five distinct ranked recommendations per profile), asynchronous local search, edit and swap, discount counterfactual and mock reservation.
- Assumptions and reset: delivery reward toggle, illustrative pricing details, sample portion rules, reset via drawer or Shift+R outside text inputs.

## Test the complete demo

1. Open the three-line menu and select **Budget settings**. Set a ₹1,500 monthly budget, choose Simple and save. The sheet shows ₹1,132 left. Turn on Budget Mode with the header switch.
2. Open Food and ask Budget AI for `Veg high-protein dinner under ₹185 including fees`. Three venues fit.
3. Open Roll & Bowl. The optimizer can recommend the individually orderable Paneer Roll, or open Other picks and choose Paneer Roll + Lime Soda for ₹174.03. Pay **only in the simulated UI**. Check ₹957.97 remaining in the confirmation and Budget settings.
4. Ask for `Dineout for 4 friends (mixed) under ₹1,500`. Open Table Budget at Copper Table, book a slot and select **Choose dishes** on the reservation confirmation.
5. Explore the three profiles and **View alternatives** (up to five per profile) or choose Custom. Add Paneer Makhani, Chicken Handi, Jeera Rice, and two Tandoori Roti. Subtotal ₹760; bill ₹798. Add the suggested ₹39 Masala Papad: bill ₹671.16 and actual saving ₹126.84.
6. Confirm the meal selection and check that the reservation code stays the same. To try a table-only booking, open a restaurant detail page in Dineout, book a table and select **Done**. Open assumptions to see the fee rules and reset.

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Use `PLAYWRIGHT_CHROME=1 npm run test:e2e` to use an installed Google Chrome instead. The E2E harness serves production assets via browser route fixtures; it does not require a web server or network.

The unit runner uses Node's native TypeScript support and deterministic generated property cases because the requested Vitest/fast-check packages could not be completely resolved from the offline cache. Browser tests cover checkout, shared state, group savings, meal categories, independent table booking, ranked alternatives, standard homepage search, persistence, basic accessibility and responsive layout. Automated browser execution in the restricted local agent environment was blocked by OS sandbox restrictions; run the Playwright suite on your machine to verify full UI coverage.

## Architecture

- `src/lib/`: plain TypeScript pricing, budget, fit ranking, parser and table solver.
- `src/data/`: separate mock catalogs, validation, configuration and pinned seed.
- `src/connector/`: typed, mocked service adapter.
- `src/store/`: Zustand shared state, local persistence, idempotent transaction guard.
- `src/ui/`: mobile-first feature screens and sheets.
- `tests/`: isolated engine, connector/store integration and browser scenario tests.

See [DECISIONS.md](DECISIONS.md) for the prototype assumptions and [BUDGET_FORECASTING.md](docs/BUDGET_FORECASTING.md) for the forecasting design. The prediction module is implemented. The live demo uses actual spending because it does not supply the daily history the forecast requires.

## Original visual assets

`public/images/food-atlas.jpg` is an original AI-generated local raster atlas (four columns by three rows) of Indian food and restaurant interiors. No Swiggy logos, typography or photographs were reproduced. Prompt: authentic food editorial photos of paneer roll, rajma rice, dosa, sandwich, biryani, pizza, noodles, grill platter, three restaurant interiors, and thali; warm natural lighting, equal square cells, no text or logos.

## Scope

No live orders, payments, backend, video or deployment. Final integration push and any merge to main require approval.
