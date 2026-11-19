import { test as base } from "@playwright/test";
import { CartPage } from "./pages/cart-page";
import { CheckoutPage } from "./pages/checkout-page";
import { KidsMenuPage } from "./pages/kids-menu-page";
import { MenuPage } from "./pages/menu-page";
import { StoreApi } from "./store-api";

type Fixtures = {
  /** Store API, logged in as STORE_USERNAME (shares cookies with the page). */
  api: StoreApi;
  menuPage: MenuPage;
  kidsMenuPage: KidsMenuPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
};

export const test = base.extend<Fixtures>({
  api: async ({ page }, use) => {
    const api = new StoreApi(page.request);
    // Every test starts from the same place: empty cart, wallet at 100.00 BC.
    await api.resetUserState();
    await use(api);
  },
  menuPage: async ({ page }, use) => use(new MenuPage(page)),
  kidsMenuPage: async ({ page }, use) => use(new KidsMenuPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

export { expect } from "@playwright/test";
