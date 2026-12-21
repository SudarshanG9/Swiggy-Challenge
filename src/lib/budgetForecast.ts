import type { Paise } from "./types.ts";

export interface SpendingHistory {
  today: number;
  daysRemaining: number;
  // Supply only fully observed days. An explicit zero is a day with no spend.
  days: readonly { day: number; total: Paise; orders: number }[];
}

const MIN_DAYS = 14;
const MIN_ORDERS = 5;
const LOOKBACK_DAYS = 56;
const VALIDATION_DAYS = 7;
const ALPHA = 0.25;

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function smoothedDailySpend(values: readonly Paise[]) {
  const initial = values.slice(0, VALIDATION_DAYS);
  return values
    .slice(initial.length)
    .reduce(
      (level, value) => ALPHA * value + (1 - ALPHA) * level,
      mean(initial),
    );
}

export function forecastRemainingSpend(history: SpendingHistory) {
  if (
    !Number.isSafeInteger(history.today) ||
    !Number.isSafeInteger(history.daysRemaining) ||
    history.daysRemaining <= 0
  )
    return null;

  const observed = new Map<number, SpendingHistory["days"][number]>();
  for (const entry of history.days) {
    if (entry.day >= history.today || entry.day < history.today - LOOKBACK_DAYS)
      continue;
    if (
      !Number.isSafeInteger(entry.day) ||
      !Number.isSafeInteger(entry.total) ||
      entry.total < 0 ||
      !Number.isSafeInteger(entry.orders) ||
      entry.orders < 0 ||
      (entry.orders === 0 && entry.total !== 0) ||
      observed.has(entry.day)
    )
      return null;
    observed.set(entry.day, entry);
  }

  const recent = [];
  for (
    let day = history.today - 1;
    day >= history.today - LOOKBACK_DAYS;
    day--
  ) {
    const entry = observed.get(day);
    if (!entry) break;
    recent.push(entry);
  }
  if (
    recent.length < MIN_DAYS ||
    recent.reduce((sum, entry) => sum + entry.orders, 0) < MIN_ORDERS
  )
    return null;

  const spend = recent.reverse().map((entry) => entry.total);
  const horizon = Math.min(history.daysRemaining, VALIDATION_DAYS);
  let meanError = 0;
  let ewmaError = 0;
  // Predict each held-out window using only the days before that window.
  for (
    let end = spend.length - VALIDATION_DAYS;
    end <= spend.length - horizon;
    end++
  ) {
    const training = spend.slice(0, end);
    const actual = spend
      .slice(end, end + horizon)
      .reduce((sum, value) => sum + value, 0);
    meanError += Math.abs(actual - mean(training) * horizon);
    ewmaError += Math.abs(actual - smoothedDailySpend(training) * horizon);
  }
  const useEwma = ewmaError < meanError;
  const daily = useEwma ? smoothedDailySpend(spend) : mean(spend);
  return {
    method: useEwma ? ("ewma" as const) : ("mean" as const),
    expectedSpend: Math.round(daily * history.daysRemaining),
  };
}
