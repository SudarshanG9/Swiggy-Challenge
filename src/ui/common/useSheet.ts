import { useSearchParams } from "react-router-dom";
export type SheetName = "spend" | "assistant" | "assumptions";
export function useSheet() {
  const [params, setParams] = useSearchParams();
  return {
    sheet: params.get("sheet"),
    openSheet: (name: SheetName) =>
      setParams((p) => {
        const n = new URLSearchParams(p);
        n.set("sheet", name);
        return n;
      }),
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
