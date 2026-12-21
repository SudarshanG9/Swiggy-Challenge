# Proposed spending intelligence (not yet implemented)

## Objective

Forecast future discretionary delivery spending in paise from the user's completed-order history, then re-rank valid all-in catalog choices toward the user's spending preference. Do not forecast how many meals a person should eat, prescribe portion sizes, or block orders.

## Recommended first model: exponentially weighted moving average (EWMA)

Aggregate each **fully observed** calendar day into a single total of completed delivery purchases. Include actual zero-spend days; do not treat missing history as zero. Retain timestamps and currency; exclude failed payments, cancelled orders and refunds (or subtract refunds on their recorded dates). This is account-level spending history, not menu nutrition data.

Let x[t] be spending on day t and m[t] the smoothed daily spend estimate:
`m[t] = alpha * x[t] + (1-alpha) * m[t-1]`.

Start with alpha = 0.25 (tune by backtesting). Initialize to the mean of the first week of complete days. Forecast future spend for H days as `F = H * m[t]`. For example, if smoothed daily delivery spending is ₹45 and 10 days remain after today, projected further spending is ₹450. This is not an order-count target or a required additional spend.

## How to connect it to the optimizer

1. Calculate R, actual remaining budget from the ledger.
2. Calculate F, the estimate for future days (exclude today's candidate purchase).
3. Enumerate actual available menu choices and use the existing exact all-in pricing engine.
4. Use `max(0, C + F - R)` for candidate final price C as a **soft monetary forecast-overrun signal** in ranking. Combine a normalized signal with price preference and catalog popularity. A candidate must still respect actual balance and an explicit user-requested price limit to get a budget-match label.
5. Preserve normal catalog access, user-selected spending preference, and checkout. The forecast is not a hard cap, food recommendation about adequacy, or a reason to suppress available options. In settings only, show estimated month-end spending and an uncertainty range.
6. Update the forecast following each successful transaction (and when a day closes); recalculate when the budget or availability changes.

Example (illustrative): R = ₹700 and F = ₹450. A ₹250 all-in candidate has estimated future headroom of ₹0; a ₹300 candidate has estimated overrun of ₹50. Both are within actual remaining funds; the ranking can prefer the first without preventing the second.

## Cold start, validation and upgrades

- Initial implementation should remain catalog-only until at least 14 fully observed days and 5 completed purchases are available. The current demo has only two seeded orders and a pinned day; it is not valid training data.
- Store an observation start date and actual transaction timestamps, use local calendar periods, and distinguish missing days from verified no-purchase days.
- Backtest with rolling forecast origins using only earlier data. Compare EWMA to a historical-mean baseline with MAE on horizon-total spend; choose alpha by past-only validation. If the history is sparse or the model does not beat the baseline, retain the simpler behavior.
- Once enough dated data exists, consider Holt's damped trend model for gradual changes and day-of-week averages for weekly effects. Validate before enabling either. Estimate uncertainty from past forecast errors rather than promising exact savings.
- Keep computation local, use completed-order totals only, support opt-out/reset, and never use sensitive attributes. No ML service or external account access is required.

## Suggested module boundaries

- `history.ts`: actual dated, reconciled daily spending series.
- `forecast.ts`: baseline, EWMA, holdout evaluation and uncertainty.
- `budgetRecommendations.ts`: forecast-aware ranking signal, not an order allowance.
- Budget settings sheet: forecast explanation only when enough history exists.
