export type Paise = number;
export const rupees = (r: number): Paise => Math.round(r * 100);
export const mulBps = (amt: Paise, bps: number): Paise =>
  Math.round((amt * bps) / 10000);
export const floorRupee = (p: Paise): Paise => Math.floor(p / 100) * 100;
export const formatINR = (p: Paise): string =>
  "₹" +
  (p === 0 ? 0 : p / 100).toLocaleString("en-IN", {
    minimumFractionDigits: p % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export const approximateINR = (p: Paise) =>
  formatINR(Math.round(p / 100) * 100);
