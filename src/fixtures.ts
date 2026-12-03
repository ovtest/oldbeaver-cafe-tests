import { test as base } from "@playwright/test";
import { CartPage } from "./pages/cart-page";
import { CheckoutPage } from "./pages/checkout-page";
import { Header } from "./pages/header";
import { ReviewsPage } from "./pages/reviews-page";
import { KidsMenuPage } from "./pages/kids-menu-page";
import { MenuPage } from "./pages/menu-page";
import { OrderPage } from "./pages/order-page";
import { OrdersPage } from "./pages/orders-page";
import { WalletPage } from "./pages/wallet-page";
import { StoreApi } from "./store-api";

type Fixtures = {
  /** Store API, logged in as STORE_USERNAME (shares cookies with the page). */
  api: StoreApi;
  menuPage: MenuPage;
  kidsMenuPage: KidsMenuPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  walletPage: WalletPage;
  ordersPage: OrdersPage;
  orderPage: OrderPage;
  header: Header;
  reviewsPage: ReviewsPage;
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
  walletPage: async ({ page }, use) => use(new WalletPage(page)),
  ordersPage: async ({ page }, use) => use(new OrdersPage(page)),
  orderPage: async ({ page }, use) => use(new OrderPage(page)),
  header: async ({ page }, use) => use(new Header(page)),
  reviewsPage: async ({ page }, use) => use(new ReviewsPage(page)),
});

export { expect } from "@playwright/test";
