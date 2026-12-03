import type { Locator, Page } from "@playwright/test";

/** The header shown on every page. */
export class Header {
  readonly banner: Locator;
  readonly nav: Locator;
  readonly cart: Locator;
  readonly cartCount: Locator;
  readonly wallet: Locator;
  readonly balance: Locator;
  readonly orders: Locator;
  readonly username: Locator;
  readonly logout: Locator;
  readonly login: Locator;
  readonly signup: Locator;

  constructor(page: Page) {
    this.banner = page.getByTestId("demo-banner");
    // The menu links are found by role and name, not test ID, so the same locator also works on the
    // kids menu page (which has no test IDs).
    this.nav = page.getByRole("navigation", { name: "Main" });
    this.login = page.getByTestId("header-login");
    this.signup = page.getByTestId("header-signup");
    this.cart = page.getByTestId("header-cart");
    this.cartCount = page.getByTestId("header-cart-count");
    this.wallet = page.getByTestId("header-wallet");
    this.balance = page.getByTestId("header-balance");
    this.orders = page.getByTestId("header-orders");
    this.username = page.getByTestId("header-username");
    this.logout = page.getByTestId("header-logout");
  }

  /** One link of the main menu, e.g. navLink("Reviews"). `exact` keeps "Beavers menu" from matching "Kids menu". */
  navLink(name: string): Locator {
    return this.nav.getByRole("link", { name, exact: true });
  }
}
