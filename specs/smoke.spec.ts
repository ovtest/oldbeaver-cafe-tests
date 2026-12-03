import { expect, test } from "@playwright/test";

// Quick "is the store alive?" checks. They don't change any data.

test("health endpoint reports ok and 9 dishes", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: "ok", dishes: 9 });
});

test("home page shows the cafe and links to both menus", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Old Beaver's Cafe");
  await expect(page.getByTestId("home-title")).toHaveText("Old Beaver's Cafe");
  await expect(page.getByTestId("demo-banner")).toContainText("Nothing is sold");

  await page.getByTestId("home-link-menu").click();
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByTestId("page-title")).toHaveText("Beavers menu");
});

test("the logged-in user is shown in the header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("header-username")).toHaveText(new RegExp(`^${process.env.STORE_USERNAME}$`, "i"));
});

test("unknown pages answer 404 with a friendly page", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByTestId("page-title")).toHaveText("Page not found");
});

test.describe("logged out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the cart redirects to Log in and remembers where to go back", async ({ page }) => {
    await page.goto("/cart");
    await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);
    await expect(page.getByTestId("header-login")).toBeVisible();
  });

  // The other pages marked 🔒 in the spec. Reading `next` from the URL avoids writing %2F by hand.
  for (const path of ["/checkout", "/orders", "/orders/1", "/wallet"]) {
    test(`${path} redirects to Log in`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/login\?/);
      expect(new URL(page.url()).searchParams.get("next")).toBe(path);
    });
  }
});
