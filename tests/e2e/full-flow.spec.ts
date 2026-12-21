import { test, expect } from "./fixture";
test("budget setup, constraint search, checkout and group smart save", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "What are you in the mood for?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "false");
  await page.getByRole("switch", { name: "Budget Mode" }).click();
  await page.getByRole("button", { name: "Budget settings" }).click();
  await expect(
    page.getByRole("dialog", { name: "Budget settings" }),
  ).toBeVisible();
  await expect(page.getByText("₹1,132 left", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Simple", exact: true }).click();
  await page.getByRole("button", { name: "Save budget" }).click();
  await page.getByRole("switch", { name: "Budget Mode" }).click();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "true");
  await expect(page.locator(".topbar")).not.toContainText("₹");
  await expect(page.locator(".nearby-card small").first()).toHaveText(
    /^₹[\d,.]+$/,
  );
  await page.getByRole("link", { name: "Food", exact: true }).click();
  await expect(
    page.getByText("Within budget", { exact: false }).first(),
  ).toBeVisible();
  await expect(page.getByText("Active Cap:", { exact: false })).toHaveCount(0);
  await expect(page.locator(".restaurant-list")).not.toContainText(
    /all[- ]in/i,
  );
  await page.getByRole("button", { name: "Ask Budget AI" }).click();
  await page
    .getByRole("textbox", { name: "Budget assistant message" })
    .fill("Veg high-protein dinner under ₹185 all-in");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText(
      /Found 3 vegetarian places under ₹185 including estimated fees/,
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show in feed" }).click();
  await expect(page.getByRole("button", { name: "Remove Veg" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove High Protein" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove Cap: ₹185" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Roll & Bowl/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Other picks", exact: true }).click();
  await expect(page.locator(".meal-suggestion")).not.toContainText(
    /all[- ]in/i,
  );
  await page
    .locator(".budget-menu-option")
    .filter({ hasText: "₹174.03" })
    .getByRole("button", { name: "Add", exact: true })
    .click();
  await page.getByRole("button", { name: /2 items · ₹174.03/ }).click();
  await expect(
    page.getByText("₹174.03", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("₹957.97 left after this order")).toBeVisible();
  await page.getByRole("button", { name: "Pay ₹174.03 (demo)" }).click();
  await expect(
    page.getByRole("heading", { name: "Order simulated!" }),
  ).toBeVisible();
  await expect(page.getByText("₹957.97 left", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to food" }).click();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Ask Budget AI" }).click();
  await page
    .getByRole("button", { name: "Dineout for 4 friends (mixed) under ₹1,500" })
    .click();
  await expect(
    page.getByText(/Table Budget is ready for 4 people, mixed, under ₹1,500/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open Table Budget" }).click();
  await expect(
    page.getByRole("heading", { name: "Copper Table" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Book Table", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm reservation (demo)" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Table reserved!" }),
  ).toBeVisible();
  const reservationCode = await page.locator(".confirmation-code").innerText();
  await page.getByRole("button", { name: "Choose dishes" }).click();
  await expect(page.getByLabel("Table budget")).toHaveValue("1500");
  await expect(
    page.getByRole("button", { name: "Mixed", exact: true }),
  ).toHaveClass(/selected/);
  await page
    .getByRole("button", { name: "Custom", exact: true })
    .click({ timeout: 20000 });
  await page.getByRole("button", { name: "Add dish", exact: true }).click();
  await page
    .getByRole("button", { name: "Add Paneer Makhani", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Chicken Handi", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Jeera Rice", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add Tandoori Roti", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add one Tandoori Roti", exact: true })
    .click();
  await page.getByRole("button", { name: "Close sheet" }).click();
  await expect(page.getByText("₹798", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("₹-0", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Smart Save", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add to Save ₹126.84" }).click();
  await expect(
    page.getByText("₹671.16", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm meal selection" }).click();
  await expect(
    page.getByRole("heading", { name: "Meal selection saved" }),
  ).toBeVisible();
  await expect(page.locator(".confirmation-code")).toHaveText(reservationCode);
  await expect(page.getByText("₹167.79 per person")).toBeVisible();
  await page.getByRole("button", { name: "Assumptions and settings" }).click();
  await expect(page.getByText("₹17.58 incl. GST")).toBeVisible();
  await page.getByRole("button", { name: "Reset demo to seed" }).click();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "false");
  expect(errors).toEqual([]);
});
test("budget and cart persist, keyboard reset excludes text entry", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Budget settings" }).click();
  await page.getByRole("button", { name: "Save budget" }).click();
  await page.getByRole("switch", { name: "Budget Mode" }).click();
  await page.reload();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Ask Budget AI" }).click();
  const input = page.getByRole("textbox", { name: "Budget assistant message" });
  await input.fill("Dinner");
  await input.press("Shift+R");
  await expect(input).toHaveValue("DinnerR");
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Close sheet" }).click();
  await page.locator("body").press("Shift+R");
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "false");
});
