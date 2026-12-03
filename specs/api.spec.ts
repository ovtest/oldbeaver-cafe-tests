import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";
import { errorOf } from "../src/store-api";

// API tests: fast checks of the business rules without a browser page.
// (The "api" fixture still opens a page because it shares the page's login cookie.)

test.describe("cart API rules", () => {
  test("a dish that is coming soon can't be added", async ({ api }) => {
    const res = await api.addToCart(DISHES.redwoodWaffles.id, 1);
    expect(res.status()).toBe(400);
    expect((await errorOf(res)).code).toBe("PRODUCT_NOT_AVAILABLE");
  });

  test("parentAuthorization must be exactly true", async ({ api }) => {
    for (const value of [undefined, false]) {
      const res = await api.addToCart(DISHES.wholeCabbageTree.id, 1, value);
      expect((await errorOf(res)).code).toBe("PARENT_AUTH_REQUIRED");
    }
    const ok = await api.addToCart(DISHES.wholeCabbageTree.id, 1, true);
    expect(ok.status()).toBe(200);
  });

  test("quantity is capped at 10 per dish", async ({ api }) => {
    await api.addToCart(DISHES.woodChips.id, 8);

    const capped = await api.addToCart(DISHES.woodChips.id, 5);
    expect(capped.status()).toBe(200);
    expect((await capped.json()).added).toMatchObject({ added: 2, quantity: 10, capped: true });

    const full = await api.addToCart(DISHES.woodChips.id, 1);
    expect((await errorOf(full)).code).toBe("QUANTITY_LIMIT");
  });

  for (const quantity of [0, 11, 2.5, -1, "abc"]) {
    test(`quantity ${JSON.stringify(quantity)} is invalid`, async ({ api }) => {
      const res = await api.addToCart(DISHES.carrotTreeRoots.id, quantity as number);
      expect(res.status()).toBe(400);
      expect((await errorOf(res)).code).toBe("INVALID_QUANTITY");
    });
  }
});

test.describe("API without login", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the cart needs a logged-in user", async ({ request }) => {
    const res = await request.get("/api/cart");
    expect(res.status()).toBe(401);
    expect((await errorOf(res)).code).toBe("NOT_LOGGED_IN");
  });

  const protectedCalls = [
    { method: "GET", path: "/api/wallet" },
    { method: "POST", path: "/api/wallet/refill" },
    { method: "GET", path: "/api/orders" },
    { method: "GET", path: "/api/orders/1" },
    { method: "POST", path: "/api/checkout" },
  ] as const;
  for (const { method, path } of protectedCalls) {
    test(`${method} ${path} needs a logged-in user`, async ({ request }) => {
      const res = await request.fetch(path, { method, data: method === "POST" ? { delivery: "cafe" } : undefined });
      expect(res.status()).toBe(401);
      expect((await errorOf(res)).code).toBe("NOT_LOGGED_IN");
    });
  }
});
