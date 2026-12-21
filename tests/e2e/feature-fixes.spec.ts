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
  await expect(
    page.getByRole("heading", { name: "Copper Table" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Plan Table Budget" }),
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
    page.getByText("Table only · choose food at the restaurant."),
  ).toBeVisible();
  await expect(page.getByText("3 guests · 19:30")).toBeVisible();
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
