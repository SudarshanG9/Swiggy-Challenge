import { useSearchParams } from "react-router-dom";
export type SheetName =
  "menu" | "spend" | "assistant" | "assumptions" | "filters";
export function useSheet() {
  const [params, setParams] = useSearchParams();
  return {
    sheet: params.get("sheet"),
    openSheet: (name: SheetName, replace = false) =>
      setParams(
        (p) => {
          const n = new URLSearchParams(p);
          n.set("sheet", name);
          return n;
        },
        { replace },
      ),
    closeSheet: () =>
      setParams(
        (p) => {
          const n = new URLSearchParams(p);
          n.delete("sheet");
          return n;
        },
        { replace: true },
      ),
  };
}
