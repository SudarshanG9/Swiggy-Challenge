export interface Clock {
  today(): number;
}
export const pinnedClock = (day = 6): Clock => ({ today: () => day });
