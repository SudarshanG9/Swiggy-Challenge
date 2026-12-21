import { solveTable } from "./tableSolver.ts";
import type { Dish, TableParams } from "./types.ts";
self.onmessage = (e: MessageEvent<{ menu: Dish[]; params: TableParams }>) => {
  self.postMessage(solveTable(e.data.menu, e.data.params));
};
