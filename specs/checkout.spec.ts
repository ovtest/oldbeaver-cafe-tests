import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";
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
