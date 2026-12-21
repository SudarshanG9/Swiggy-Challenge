import { test, expect } from "./fixture";

test("meal category is an independent removable constraint", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Food", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Roll & Bowl" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Breakfast", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove breakfast" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "South Table" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Roll & Bowl" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Remove breakfast" }).click();
  await expect(
    page.getByRole("heading", { name: "Roll & Bowl" }),
  ).toBeVisible();
});

test("Dineout detail supports ordinary bookings independently of meal planning", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Dineout", exact: true }).click();
  await page.getByRole("button", { name: "View Copper Table details" }).click();
  const venue = page.locator(".venue-detail");
  await expect(
    venue.getByRole("heading", { name: "Copper Table" }),
  ).toBeVisible();
  await expect(
    venue.getByRole("button", { name: "Plan Table Budget" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fewer guests" }).click();
  await page.getByRole("button", { name: "Book Table", exact: true }).click();
  await expect(page.getByRole("button", { name: "7:30 PM" })).toBeVisible();
  await page
    .getByRole("button", { name: "Confirm reservation (demo)" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Table reserved!" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Your table is reserved. You can choose dishes now or at the restaurant.",
    ),
  ).toBeVisible();
  await expect(page.getByText("3 guests · 19:30")).toBeVisible();
  const confirmationCode = await page.locator(".confirmation-code").innerText();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Discover dining spots" }),
  ).toBeVisible();
  await page.goto("/#/dineout/confirmation");
  await expect(page.locator(".confirmation-code")).toHaveText(confirmationCode);
  await page.getByRole("button", { name: "Choose dishes" }).click();
  await expect(
    page.getByText("Table reserved for 3 guests at 19:30."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "More guests" })).toHaveCount(
    0,
  );
});

test("table budget displays and switches between distinct ranked alternatives", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Dineout", exact: true }).click();
  await page
    .getByRole("button", { name: "Plan Table Budget", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Smart combinations" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Book Table", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm reservation (demo)" })
    .click();
  await page.getByRole("button", { name: "Choose dishes" }).click();
  await expect(
    page.getByRole("button", { name: "Balanced", exact: true }),
  ).toBeVisible({ timeout: 20000 });
  await expect(page.getByText("Option 1 of 5")).toBeVisible();
  await page.getByRole("button", { name: "View alternatives (4)" }).click();
  await expect(
    page.getByRole("button", { name: /Choose option / }),
  ).toHaveCount(5);
  const before = await page.locator(".group-menu").innerText();
  await page.getByRole("button", { name: /Choose option 2/ }).click();
  await expect(page.getByText("Option 2 of 5")).toBeVisible();
  expect(await page.locator(".group-menu").innerText()).not.toBe(before);
  await page
    .getByRole("button", { name: "Budget-Friendly", exact: true })
    .click();
  await expect(page.getByText("Option 1 of 5")).toBeVisible();
  await expect(
    page.getByText("Plan covers the group and fits the budget."),
  ).toBeVisible();
});

test("normal homepage search does not turn on Budget Mode", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Search food on home" })
    .fill("Biryani");
  await page.getByRole("button", { name: "Search food", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Search restaurants or dishes" }),
  ).toHaveValue("Biryani");
  await expect(
    page.getByRole("heading", { name: "Biryani Yard" }),
  ).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "false");
});

test("budget settings live in the sidebar and saving preserves the switch state", async ({
  page,
}) => {
  await page.goto("/");
  const budgetSwitch = page.getByRole("switch", { name: "Budget Mode" });
  const menuButton = page.getByRole("button", { name: "Open menu" });
  const settings = page.getByRole("dialog", { name: "Budget settings" });
  await expect(
    page.getByRole("button", { name: "Set up Budget Mode" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Budget settings" }),
  ).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Budget picks" })).toHaveCount(
    0,
  );
  await budgetSwitch.click();
  const menu = page.getByRole("dialog", { name: "Menu", exact: true });
  await expect(menu).toBeVisible();
  await expect(settings).toHaveCount(0);
  await menu.getByRole("button", { name: "Budget settings" }).click();
  await expect(settings).toBeVisible();
  await expect(menu).toBeHidden();
  await expect(page.getByText("₹1,132 left", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "High", exact: true }).click();
  await settings.getByRole("button", { name: "Save budget" }).click();
  await expect(menuButton).toBeFocused();
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("heading", { name: "Budget picks" })).toHaveCount(
    0,
  );
  await budgetSwitch.press("Space");
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "true");
  await expect(
    page.getByRole("heading", { name: "Budget picks" }),
  ).toBeVisible();
  await expect(page.locator(".topbar")).not.toContainText("₹");
  await page.getByRole("link", { name: "Food", exact: true }).click();
  await expect(
    page.getByText("Within budget", { exact: false }).first(),
  ).toBeVisible();
  await menuButton.click();
  await menu.getByRole("button", { name: "Budget settings" }).click();
  await expect(
    page.getByRole("button", { name: "High", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Simple", exact: true }).click();
  await settings.getByRole("button", { name: "Save budget" }).click();
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "true");
  await budgetSwitch.click();
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("Within budget", { exact: false })).toHaveCount(
    0,
  );
  await menuButton.click();
  await menu.getByRole("button", { name: "Budget settings" }).click();
  await expect(
    page.getByRole("button", { name: "Simple", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await settings.getByRole("button", { name: "Weekly", exact: true }).click();
  await settings.getByLabel("Total weekly budget").fill("800");
  await settings.getByRole("button", { name: "Save budget" }).click();
  await page.reload();
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "false");
  await budgetSwitch.click();
  await expect(budgetSwitch).toHaveAttribute("aria-checked", "true");
  await expect(
    page.getByText("Within budget", { exact: false }).first(),
  ).toBeVisible();
  await menuButton.click();
  await menu.getByRole("button", { name: "Budget settings" }).click();
  await expect(settings.getByLabel("Total weekly budget")).toHaveValue("800");
});

test("budget confirmation stays visible on short screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Budget settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Budget settings" });
  const save = dialog.getByRole("button", { name: "Save budget" });
  await expect(save).toBeInViewport({ ratio: 0.95 });
  await save.click();
  await expect(
    page.getByRole("switch", { name: "Budget Mode" }),
  ).toHaveAttribute("aria-checked", "false");
});

test("rejects invalid table budgets and keeps a custom plan across reload", async ({
  page,
}) => {
  await page.goto("/#/dineout/table/copper");
  await page.getByRole("button", { name: "Book Table", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirm reservation (demo)" })
    .click();
  await page.getByRole("button", { name: "Choose dishes" }).click();
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  const budget = page.getByLabel("Table budget");
  await budget.fill("0");
  await budget.press("Enter");
  await expect(budget).toHaveValue("1500");
  await expect(
    page.getByText("Enter a budget from ₹1 to ₹10,00,000."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add dish", exact: true }).click();
  await page
    .getByRole("button", { name: "Add Paneer Makhani", exact: true })
    .click();
  await page.getByRole("button", { name: "Close sheet" }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Custom", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .locator(".group-menu")
      .getByRole("heading", { name: "Paneer Makhani" }),
  ).toBeVisible();
});

test("Food filters work independently of Ask Budget AI", async ({ page }) => {
  await page.goto("/#/food");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Filters", exact: true });
  await expect(panel).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Ask Budget AI" })).toHaveCount(
    0,
  );
  await panel
    .getByRole("combobox", { name: "Cuisine", exact: true })
    .selectOption({ label: "South Indian" });
  await panel
    .getByRole("combobox", { name: "Minimum rating" })
    .selectOption("4.5");
  await panel
    .getByRole("combobox", { name: "Meal time" })
    .selectOption("breakfast");
  await panel.getByLabel("Maximum total including fees (₹)").fill("185");
  await panel.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.locator(".restaurant-card h3")).toHaveText(["South Table"]);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await panel.getByRole("button", { name: "Clear all" }).click();
  await panel.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.locator(".restaurant-card")).toHaveCount(8);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Budget settings" }).click();
  await page.getByRole("button", { name: "Save budget" }).click();
  await page.getByRole("switch", { name: "Budget Mode" }).click();
  await page.getByRole("button", { name: "Ask Budget AI" }).click();
  await expect(
    page.getByRole("dialog", { name: "Ask Budget AI" }),
  ).toBeVisible();
});
