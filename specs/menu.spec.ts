import { DISHES } from "../src/constants";
import { expect, test } from "../src/fixtures";

test.describe("Beavers menu (with test IDs)", () => {
  test("shows 6 dishes with prices", async ({ menuPage }) => {
    await menuPage.goto();
    await expect(menuPage.cards).toHaveCount(6);
    await expect(menuPage.card(DISHES.woodChips.id).getByTestId("product-price")).toHaveText("7.99 BC");
  });

  // Every sort option, written out by hand. Hand-written lists are easy to read and to check against the
  // menu; computing them in the test would just copy the store's own logic.
  const beaverSorts = {
    "name-asc": ["Fresh green leaves", "Large logs pile (organic)", "Redwood waffles", "Small logs pile", "Wood Birthday Cake", "Wood chips"],
    "name-desc": ["Wood chips", "Wood Birthday Cake", "Small logs pile", "Redwood waffles", "Large logs pile (organic)", "Fresh green leaves"],
    "price-asc": ["Wood chips", "Fresh green leaves", "Small logs pile", "Redwood waffles", "Large logs pile (organic)", "Wood Birthday Cake"],
    "price-desc": ["Wood Birthday Cake", "Large logs pile (organic)", "Redwood waffles", "Small logs pile", "Fresh green leaves", "Wood chips"],
  };
  for (const [sort, names] of Object.entries(beaverSorts)) {
    test(`sorts ${sort}`, async ({ menuPage, page }) => {
      await menuPage.goto();
      await menuPage.sort.selectOption(sort);
      await expect(page).toHaveURL(new RegExp(`sort=${sort}`));
      await expect(menuPage.names).toHaveText(names);
    });
  }

  test("the sort is kept in the address, so a link or reload keeps it", async ({ menuPage }) => {
    await menuPage.goto("price-asc");
    await expect(menuPage.sort).toHaveValue("price-asc");
    await expect(menuPage.names.first()).toHaveText("Wood chips");
  });

  test("an unknown sort in the address falls back to Chef's order", async ({ menuPage }) => {
    await menuPage.goto("cheapest-first");
    await expect(menuPage.sort).toHaveValue("menu");
    await expect(menuPage.cards).toHaveCount(6);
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

  // No test IDs here, so the options are chosen by the text a user reads (label), not by value.
  const kidsSorts = {
    "Name: A to Z": ["A whole Cabbage Tree", "Carrot Tree roots", "Turnip Tree roots"],
    "Name: Z to A": ["Turnip Tree roots", "Carrot Tree roots", "A whole Cabbage Tree"],
    "Price: low to high": ["Carrot Tree roots", "Turnip Tree roots", "A whole Cabbage Tree"],
    "Price: high to low": ["A whole Cabbage Tree", "Turnip Tree roots", "Carrot Tree roots"],
  };
  for (const [label, names] of Object.entries(kidsSorts)) {
    test(`sorts "${label}"`, async ({ kidsMenuPage }) => {
      await kidsMenuPage.goto();
      await kidsMenuPage.sort.selectOption({ label });
      await expect(kidsMenuPage.dishNames()).toHaveText(names);
    });
  }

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
