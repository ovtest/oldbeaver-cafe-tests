import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";
import { errorOf } from "../src/store-api";

// R8: Refill sets the balance to exactly 100.00 BC. The wallet page lists every payment and refill, newest first.
// Every test asks for the `api` fixture, even when it only uses the page: that fixture empties the cart
// and fills the wallet before the test starts.

test.describe("wallet page", () => {
  test("a full wallet can't be refilled", async ({ api, walletPage }) => {
    expect((await api.me()).balanceCents).toBe(10000);
    await walletPage.goto();

    await expect(walletPage.balance).toHaveText("100.00 BC");
    await expect(walletPage.refill).toBeDisabled();
    await expect(walletPage.fullNote).toHaveText("Your wallet is full. Spend some coins first.");
  });

  test("a payment shows in the history, and Refill tops the wallet up to 100.00 BC", async ({ api, walletPage }) => {
    const order = await api.placeOrder([{ productId: DISHES.woodChips.id, quantity: 2 }]); // 15.98
    await walletPage.goto();

    // The payment is the newest row. The store writes minus as "−" (a real minus sign, not "-").
    await expect(walletPage.balance).toHaveText("84.02 BC");
    await expect(walletPage.transaction(0).description).toHaveText(`Order #${order.id}`);
    await expect(walletPage.transaction(0).amount).toHaveText("−15.98 BC");
    await expect(walletPage.transaction(0).balanceAfter).toHaveText("84.02 BC");

    await walletPage.refill.click();

    await expect(walletPage.refillMessage).toHaveText("Refilled 15.98 BC. Your wallet is full again.");
    await expect(walletPage.balance).toHaveText("100.00 BC");
    await expect(walletPage.refill).toBeDisabled();
    // Now the refill is the newest row, and the payment moved one down.
    await expect(walletPage.transaction(0).description).toHaveText("Refill");
    await expect(walletPage.transaction(0).amount).toHaveText("+15.98 BC");
    await expect(walletPage.transaction(0).balanceAfter).toHaveText("100.00 BC");
    await expect(walletPage.transaction(1).description).toHaveText(`Order #${order.id}`);
  });

  test("a payment row links to its order", async ({ api, walletPage, orderPage, page }) => {
    const order = await api.placeOrder([{ productId: DISHES.carrotTreeRoots.id, quantity: 1 }]);
    await walletPage.goto();

    await walletPage.transaction(0).description.getByRole("link").click();

    await expect(page).toHaveURL(new RegExp(`/orders/${order.id}$`));
    await expect(orderPage.number).toHaveText(`#${order.id}`);
  });
});

test.describe("wallet API", () => {
  test("refill answers WALLET_FULL when the wallet is already full", async ({ api }) => {
    const res = await api.refill();

    expect(res.status()).toBe(400);
    expect((await errorOf(res)).code).toBe("WALLET_FULL");
  });

  test("refill adds exactly what was spent and records both transactions", async ({ api }) => {
    const order = await api.placeOrder([{ productId: DISHES.smallLogsPile.id, quantity: 2 }]); // 38.00

    const res = await api.refill();
    expect(res.status()).toBe(200);
    expect((await res.json()).addedCents).toBe(order.totalCents);

    const wallet = await api.getWallet();
    expect(wallet.balanceCents).toBe(10000);
    // Newest first: the refill, then the payment for our order.
    expect(wallet.transactions[0]).toMatchObject({ type: "refill", amountCents: 3800, balanceAfterCents: 10000 });
    expect(wallet.transactions[1]).toMatchObject({
      type: "payment",
      amountCents: -3800,
      balanceAfterCents: 6200,
      orderId: order.id,
    });
  });
});
