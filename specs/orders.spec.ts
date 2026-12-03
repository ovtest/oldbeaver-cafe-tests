import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";
import { bc, errorOf, storeDate } from "../src/store-api";

// My orders (/orders) and order details (/orders/<id>).
// The test user keeps all its orders (until the weekly cleanup), so the tests never expect an exact
// list. They create a fresh order through the API and look for that one.

test.describe("my orders", () => {
  test("a new order is listed first, with its date, delivery, item count and total", async ({ api, ordersPage }) => {
    const order = await api.placeOrder([
      { productId: DISHES.woodChips.id, quantity: 2 }, // 15.98
      { productId: DISHES.carrotTreeRoots.id, quantity: 3 }, // 18.00
    ]);
    const count = (await api.getOrders()).length;
    await ordersPage.goto();

    await expect(ordersPage.count).toHaveText(`${count} ${count === 1 ? "order" : "orders"}, newest first`);
    await expect(ordersPage.rows.first()).toHaveAttribute("data-testid", `order-row-${order.id}`);

    const row = ordersPage.row(order.id);
    await expect(row.link).toHaveText(`#${order.id}`);
    await expect(row.date).toHaveText(storeDate(order.createdAt));
    await expect(row.delivery).toHaveText("Eat in the cafe");
    await expect(row.items).toHaveText("5"); // 2 + 3 dishes, not 2 lines
    await expect(row.total).toHaveText("33.98 BC");
  });

  test("the order number opens the order details", async ({ api, ordersPage, orderPage, page }) => {
    const order = await api.placeOrder([
      { productId: DISHES.woodChips.id, quantity: 2 },
      { productId: DISHES.turnipTreeRoots.id, quantity: 1 },
    ]);
    await ordersPage.goto();

    await ordersPage.row(order.id).link.click();

    await expect(page).toHaveURL(new RegExp(`/orders/${order.id}$`));
    await expect(orderPage.number).toHaveText(`#${order.id}`);
    await expect(orderPage.date).toHaveText(storeDate(order.createdAt));
    await expect(orderPage.delivery).toHaveText("Eat in the cafe");
    await expect(orderPage.total).toHaveText("25.48 BC");
    await expect(orderPage.balanceAfter).toHaveText(bc(order.balanceAfterCents));
    // Opened from the list, not right after paying: no "Thank you" banner.
    await expect(page.getByTestId("order-confirmation")).toHaveCount(0);

    await expect(orderPage.items).toHaveCount(2);
    const chips = orderPage.item(DISHES.woodChips.id);
    await expect(chips.name).toHaveText(DISHES.woodChips.name);
    await expect(chips.price).toHaveText("7.99 BC");
    await expect(chips.quantity).toHaveText("2");
    await expect(chips.total).toHaveText("15.98 BC");
  });

  // Unknown and someone else's orders get the same page, so nobody can find out which order numbers exist.
  for (const id of ["999999999", "abc"]) {
    test(`order "${id}" shows Order not found`, async ({ api, orderPage }) => {
      await api.me(); // the api fixture also resets the cart and wallet
      await orderPage.goto(id);

      await expect(orderPage.notFound).toBeVisible();
      await expect(orderPage.title).toHaveText("Order not found");
    });
  }
});

test.describe("orders API", () => {
  test("lists my orders newest first, starting with the new one", async ({ api }) => {
    const order = await api.placeOrder([{ productId: DISHES.freshGreenLeaves.id, quantity: 1 }]);

    const orders = await api.getOrders();

    expect(orders[0]).toEqual({
      id: order.id,
      delivery: "cafe",
      totalCents: 1250,
      itemCount: 1,
      createdAt: order.createdAt,
    });
    const ids = orders.map((o) => o.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
  });

  for (const id of ["999999999", "abc"]) {
    test(`order "${id}" answers 404 ORDER_NOT_FOUND`, async ({ api }) => {
      const res = await api.getOrder(id);

      expect(res.status()).toBe(404);
      expect((await errorOf(res)).code).toBe("ORDER_NOT_FOUND");
    });
  }
});
