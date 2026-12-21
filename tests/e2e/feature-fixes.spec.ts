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
