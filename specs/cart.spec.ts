import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";

test.describe("cart", () => {
  test("adding from the menu updates the card message and the header count", async ({ api, menuPage }) => {
    await menuPage.goto();
    await menuPage.add(DISHES.woodChips.id, 2);

    await expect(menuPage.message(DISHES.woodChips.id)).toHaveText("Added 2 × Wood chips to your cart.");
    await expect(menuPage.header.cartCount).toHaveText("2");
    expect((await api.getCart()).totalCents).toBe(2 * DISHES.woodChips.priceCents);
  });

  test("adding a farm-only dish to cafe food warns that the order goes to the farm", async ({ api, menuPage }) => {
    await api.addToCart(DISHES.freshGreenLeaves.id, 1);
    await menuPage.goto();

    await expect(menuPage.card(DISHES.woodBirthdayCake.id).getByTestId("product-note-farm-only")).toHaveText(
      "🚜 Served only at Farmer Steve's farm. Your whole order will go there.",
    );
    await menuPage.add(DISHES.woodBirthdayCake.id, 1);
    await expect(menuPage.message(DISHES.woodBirthdayCake.id)).toHaveText(
      "Added 1 × Wood Birthday Cake to your cart. Heads-up: your whole order now goes to Farmer Steve's farm.",
    );
  });

  test("shows line totals and the order total", async ({ api, cartPage }) => {
    await api.addToCart(DISHES.woodChips.id, 3);
    await api.addToCart(DISHES.carrotTreeRoots.id, 1);

    await cartPage.goto();
    await expect(cartPage.lines).toHaveCount(2);
    await expect(cartPage.line(DISHES.woodChips.id).getByTestId("cart-line-total")).toHaveText("23.97 BC");
    await expect(cartPage.itemCount).toHaveText("4");
    await expect(cartPage.total).toHaveText("29.97 BC"); // 3 × 7.99 + 6.00
  });

  test("changing the quantity recalculates the total", async ({ api, cartPage }) => {
    await api.addToCart(DISHES.freshGreenLeaves.id, 1);
    await cartPage.goto();

    await cartPage.setQuantity(DISHES.freshGreenLeaves.id, 4);
    await expect(cartPage.total).toHaveText("50.00 BC");
    await expect(cartPage.header.cartCount).toHaveText("4");
  });

  // Letters can't be typed into a number field at all (the browser blocks them), so "abc" is tested via the API.
  for (const bad of ["0", "11", "2.5"]) {
    test(`quantity "${bad}" is rejected`, async ({ api, cartPage }) => {
      await api.addToCart(DISHES.freshGreenLeaves.id, 1);
      await cartPage.goto();

      await cartPage.setQuantity(DISHES.freshGreenLeaves.id, bad);
      await expect(cartPage.line(DISHES.freshGreenLeaves.id).getByTestId("cart-line-error")).toHaveText(
        "Quantity must be a whole number from 1 to 10.",
      );
      await expect(cartPage.total).toHaveText("12.50 BC");
    });
  }

  test("a filled cart links back to both menus", async ({ api, cartPage, page }) => {
    await api.addToCart(DISHES.woodChips.id, 1);
    await cartPage.goto();

    await expect(cartPage.continueKidsMenu).toBeVisible();
    await cartPage.continueMenu.click();
    await expect(page).toHaveURL(/\/menu$/);
  });

  test("removing the last dish shows the empty cart", async ({ api, cartPage }) => {
    await api.addToCart(DISHES.smallLogsPile.id, 1);
    await cartPage.goto();

    await cartPage.remove(DISHES.smallLogsPile.id);
    await expect(cartPage.empty).toBeVisible();
    await expect(cartPage.checkout).toBeDisabled();
  });
});
