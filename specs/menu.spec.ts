import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";

test.describe("Beavers menu (with test IDs)", () => {
  test("shows 6 dishes with prices", async ({ menuPage }) => {
    await menuPage.goto();
    await expect(menuPage.cards).toHaveCount(6);
    await expect(menuPage.card(DISHES.woodChips.id).getByTestId("product-price")).toHaveText("7.99 BC");
  });

  test("sorts by price, high to low", async ({ menuPage, page }) => {
    await menuPage.goto();
    await menuPage.sort.selectOption("price-desc");
    await expect(page).toHaveURL(/sort=price-desc/);
    await expect(menuPage.names).toHaveText([
      "Wood Birthday Cake",
      "Large logs pile (organic)",
      "Redwood waffles",
      "Small logs pile",
      "Fresh green leaves",
      "Wood chips",
    ]);
  });

  test("Redwood waffles is coming soon and can't be added", async ({ menuPage }) => {
    await menuPage.goto();
    const waffles = menuPage.card(DISHES.redwoodWaffles.id);
    await expect(waffles.getByTestId("product-badge-coming-soon")).toBeVisible();
    await expect(waffles.getByTestId("add-to-cart")).toBeDisabled();
  });
});

test.describe("Beaver kids menu (no test IDs: role, label and text locators)", () => {
  test("shows 3 dishes", async ({ kidsMenuPage }) => {
    await kidsMenuPage.goto();
    await expect(kidsMenuPage.count).toHaveText("3 dishes");
    await expect(kidsMenuPage.dishNames()).toHaveText([
      "Carrot Tree roots",
      "Turnip Tree roots",
      "A whole Cabbage Tree",
    ]);
  });

  test("sorts by name, A to Z", async ({ kidsMenuPage }) => {
    await kidsMenuPage.goto();
    await kidsMenuPage.sort.selectOption({ label: "Name: A to Z" });
    await expect(kidsMenuPage.dishNames()).toHaveText([
      "A whole Cabbage Tree",
      "Carrot Tree roots",
      "Turnip Tree roots",
    ]);
  });

  test("Cabbage Tree needs Parent authorization", async ({ api, kidsMenuPage }) => {
    await kidsMenuPage.goto();
    const cabbage = kidsMenuPage.dish(DISHES.wholeCabbageTree.name);

    await kidsMenuPage.add(DISHES.wholeCabbageTree.name);
    await expect(cabbage.getByRole("alert")).toHaveText("Please tick Parent authorization to order this dish.");

    await kidsMenuPage.add(DISHES.wholeCabbageTree.name, { parentAuthorization: true });
    await expect(cabbage.getByRole("status")).toHaveText("Added 1 × A whole Cabbage Tree to your cart.");
    expect((await api.getCart()).itemCount).toBe(1);
  });
});
