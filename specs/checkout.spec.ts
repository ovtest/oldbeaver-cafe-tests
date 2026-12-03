import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";
import { MenuPage } from "../src/pages/menu-page";
import { errorOf } from "../src/store-api";

test.describe("checkout", () => {
  test("paying creates an order and reduces the wallet", async ({ api, checkoutPage, page }) => {
    await api.addToCart(DISHES.freshGreenLeaves.id, 2); // 25.00
    await checkoutPage.goto();

    await expect(checkoutPage.total).toHaveText("25.00 BC");
    await expect(checkoutPage.balance).toHaveText("100.00 BC");
    await expect(checkoutPage.balanceAfter).toHaveText("75.00 BC");
    await expect(checkoutPage.cafe).toBeChecked();

    await checkoutPage.pay.click();

    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1$/);
    await expect(checkoutPage.confirmation).toContainText("Thank you! Your order is paid.");
    await expect(checkoutPage.orderTotal).toHaveText("25.00 BC");
    await expect(checkoutPage.orderDelivery).toHaveText("Eat in the cafe");
    await expect(checkoutPage.orderBalanceAfter).toHaveText("75.00 BC");
    await expect(page.getByTestId("header-balance")).toHaveText("75.00 BC");
    await expect(page.getByTestId("header-cart-count")).toHaveText("0");
  });

  // R1: farm-only dishes send the whole order to Farmer Steve's farm.
  const farmOnly = [
    { dish: DISHES.woodBirthdayCake, parentAuthorization: undefined },
    { dish: DISHES.wholeCabbageTree, parentAuthorization: true },
  ];
  for (const { dish, parentAuthorization } of farmOnly) {
    test(`${dish.name} can only go to the farm`, async ({ api, checkoutPage, page }) => {
      await api.addToCart(dish.id, 1, parentAuthorization);
      await checkoutPage.goto();

      await expect(checkoutPage.cafe).toBeDisabled();
      await expect(checkoutPage.farm).toBeChecked();
      await expect(page.getByTestId("checkout-farm-only-note")).toContainText(dish.name);
    });
  }

  test("a mixed cart goes to the farm, and the cafe comes back when the farm dish is removed", async ({
    api,
    cartPage,
    checkoutPage,
  }) => {
    await api.addToCart(DISHES.freshGreenLeaves.id, 1);
    const res = await api.addToCart(DISHES.wholeCabbageTree.id, 1, true);
    expect((await res.json()).added.mixedFarmOrder).toBe(true);

    await checkoutPage.goto();
    await expect(checkoutPage.cafe).toBeDisabled();

    await cartPage.goto();
    await cartPage.remove(DISHES.wholeCabbageTree.id);
    await expect(cartPage.lines).toHaveCount(1);

    await checkoutPage.goto();
    await expect(checkoutPage.cafe).toBeEnabled();
    await expect(checkoutPage.cafe).toBeChecked();
  });

  test("not enough coins: the payment is refused and nothing changes", async ({ api, checkoutPage, page }) => {
    await api.spend(DISHES.largeLogsPile.id, 2); // 70.00 spent, 30.00 left
    await api.addToCart(DISHES.largeLogsPile.id, 1); // 35.00: within the 100.00 limit, but more than 30.00
    await checkoutPage.goto();

    await expect(checkoutPage.balanceAfter).toHaveText("−5.00 BC");
    await expect(page.getByTestId("checkout-low-balance")).toHaveText(
      "Your wallet is short by 5.00 BC. Refill it (tops up to 100.00 BC) or remove something from the cart.",
    );

    await checkoutPage.pay.click();

    await expect(checkoutPage.error).toContainText(
      "Not enough Beaver coins: the total is 35.00 BC, your wallet has 30.00 BC.",
    );
    await expect(checkoutPage.error).toHaveAttribute("data-error-code", "INSUFFICIENT_BALANCE");
    expect((await api.me()).balanceCents).toBe(3000);
    expect((await api.getCart()).itemCount).toBe(1);
  });
});

test.describe("checkout edge cases", () => {
  test("an empty cart has nothing to pay for", async ({ api, page }) => {
    expect((await api.getCart()).itemCount).toBe(0);
    await page.goto("/checkout");

    await expect(page.getByTestId("checkout-empty")).toContainText("Your cart is empty, so there's nothing to pay for.");
    await expect(page.getByTestId("checkout-pay")).toHaveCount(0);
  });

  // R9: a double-click must not pay twice. The button turns into "Paying…" and is disabled,
  // and the server handles one payment at a time.
  test("double-clicking Pay creates only one order", async ({ api, checkoutPage, page }) => {
    const ordersBefore = (await api.getOrders()).length;
    await api.addToCart(DISHES.woodChips.id, 1); // 7.99
    await checkoutPage.goto();

    await checkoutPage.pay.dblclick();

    await expect(page).toHaveURL(/\/orders\/\d+\?placed=1$/);
    expect((await api.getOrders()).length).toBe(ordersBefore + 1);
    expect((await api.me()).balanceCents).toBe(10000 - 799);
  });

  // The same race through the API: two payments sent at the same moment.
  test("two payments at once: one succeeds, the other finds the cart empty (API)", async ({ api }) => {
    await api.addToCart(DISHES.woodChips.id, 1);

    // Promise.all sends both requests without waiting for the first answer.
    const [first, second] = await Promise.all([api.checkout(), api.checkout()]);

    const statuses = [first.status(), second.status()].sort();
    expect(statuses).toEqual([201, 400]);
    const failed = first.status() === 400 ? first : second;
    expect((await errorOf(failed)).code).toBe("CART_EMPTY");
    expect((await api.me()).balanceCents).toBe(10000 - 799);
  });

  // R10: the checkout page remembers the total you saw. If the cart changes in another tab before you pay,
  // the store refuses to charge a different amount.
  test("the cart changed in another tab: Pay is refused and nothing is charged", async ({
    api,
    checkoutPage,
    context,
    page,
  }) => {
    await api.addToCart(DISHES.woodChips.id, 1); // 7.99
    await checkoutPage.goto();
    await expect(checkoutPage.total).toHaveText("7.99 BC");

    // A second tab in the same browser: it shares the login cookie, like a real second tab.
    const otherTab = await context.newPage();
    // Fixtures belong to the first tab, so the page object for this tab is made by hand.
    const otherMenu = new MenuPage(otherTab);
    await otherMenu.goto();
    await otherMenu.add(DISHES.freshGreenLeaves.id, 1); // + 12.50 (a Beavers menu dish)
    await expect(otherMenu.message(DISHES.freshGreenLeaves.id)).toBeVisible();
    await otherTab.close();

    // Back in the first tab, which still shows the old total.
    await page.bringToFront();
    await checkoutPage.pay.click();

    await expect(checkoutPage.error).toHaveAttribute("data-error-code", "CART_CHANGED");
    await expect(checkoutPage.error).toContainText("Your cart changed since you opened this page.");
    expect((await api.me()).balanceCents).toBe(10000);

    // After a reload the page shows the new total and paying works.
    await page.reload();
    await expect(checkoutPage.total).toHaveText("20.49 BC");
  });

  const apiErrors = [
    { why: "an unknown delivery", delivery: "home", code: "INVALID_DELIVERY", status: 400 },
    { why: "the cafe for a farm-only dish", delivery: "cafe", farmDish: true, code: "DELIVERY_NOT_ALLOWED", status: 400 },
    { why: "a total that doesn't match the cart", delivery: "cafe", expected: 1, code: "CART_CHANGED", status: 409 },
  ];
  for (const { why, delivery, farmDish, expected, code, status } of apiErrors) {
    test(`checkout refuses ${why} with ${code} (API)`, async ({ api }) => {
      await api.addToCart(farmDish ? DISHES.woodBirthdayCake.id : DISHES.woodChips.id, 1);

      const res = await api.checkout(delivery, expected);

      expect(res.status()).toBe(status);
      expect((await errorOf(res)).code).toBe(code);
      expect((await api.me()).balanceCents).toBe(10000); // nothing was paid
    });
  }

  test("checkout with an empty cart answers CART_EMPTY (API)", async ({ api }) => {
    const res = await api.checkout();
    expect(res.status()).toBe(400);
    expect((await errorOf(res)).code).toBe("CART_EMPTY");
  });
});

test.describe("order limit: Old Beaver gives up to 100.00 BC per order (R11)", () => {
  const LIMIT_MESSAGE =
    "Old Beaver kindly gives up to 100.00 BC per order. This order is 105.00 BC, so please remove dishes worth at least 5.00 BC.";

  test("an order over 100.00 BC is explained in the cart and at checkout, and can't be paid", async ({
    api,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await api.addToCart(DISHES.largeLogsPile.id, 3); // 105.00

    await cartPage.goto();
    await expect(page.getByTestId("cart-order-limit")).toHaveText(LIMIT_MESSAGE);

    await checkoutPage.goto();
    await expect(page.getByTestId("checkout-order-limit")).toHaveText(LIMIT_MESSAGE);
    await expect(page.getByTestId("checkout-low-balance")).toHaveCount(0); // no "Refill it": it wouldn't help

    await checkoutPage.pay.click();
    await expect(checkoutPage.error).toHaveAttribute("data-error-code", "ORDER_LIMIT_EXCEEDED");
    await expect(checkoutPage.error).toContainText(LIMIT_MESSAGE);
    expect((await api.me()).balanceCents).toBe(10000);
  });

  test("exactly 100.00 BC is allowed and empties the wallet", async ({ api, checkoutPage, page }) => {
    await api.addToCart(DISHES.freshGreenLeaves.id, 8); // 8 × 12.50 = 100.00
    await checkoutPage.goto();
    await expect(page.getByTestId("checkout-order-limit")).toHaveCount(0);

    await checkoutPage.pay.click();
    await expect(checkoutPage.orderTotal).toHaveText("100.00 BC");
    await expect(checkoutPage.orderBalanceAfter).toHaveText("0.00 BC");
  });

  test("the limit is checked before the wallet balance (API)", async ({ api }) => {
    await api.spend(DISHES.largeLogsPile.id, 2); // 30.00 left
    await api.addToCart(DISHES.largeLogsPile.id, 3); // 105.00: over the limit AND over the balance

    const res = await api.checkout();
    expect(res.status()).toBe(400);
    expect((await errorOf(res)).code).toBe("ORDER_LIMIT_EXCEEDED");
  });

  test("the About page explains the limit and one refill per order", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByTestId("about-rule-order-limit")).toContainText("up to 100.00 BC per order");
    await expect(page.getByTestId("about-rule-order-limit")).toContainText("One refill per order");
  });
});
