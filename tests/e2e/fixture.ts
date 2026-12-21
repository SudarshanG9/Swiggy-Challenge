import { test as base, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve("dist");
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};
export const test = base.extend({
  page: async ({ page, context }, use) => {
    await context.route("https://pocket-plate.test/**", async (route) => {
      const pathname = decodeURIComponent(
        new URL(route.request().url()).pathname,
      );
      const file = resolve(
        root,
        pathname === "/" ? "index.html" : "." + pathname,
      );
      if (file !== root && !file.startsWith(root + sep)) {
        await route.fulfill({ status: 403 });
        return;
      }
      try {
        const body = await readFile(file);
        await route.fulfill({
          body,
          contentType: types[extname(file)] ?? "application/octet-stream",
        });
      } catch {
        await route.fulfill({ status: 404, body: "Not found" });
      }
    });
    await use(page);
  },
});
export { expect };
