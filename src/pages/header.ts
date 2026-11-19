import type { Locator, Page } from "@playwright/test";

/** The header shown on every page. */
export class Header {
  readonly cartCount: Locator;
  readonly balance: Locator;
  readonly username: Locator;
  readonly logout: Locator;
  readonly login: Locator;
  readonly signup: Locator;

  constructor(page: Page) {
    this.login = page.getByTestId("header-login");
    this.signup = page.getByTestId("header-signup");
    this.cartCount = page.getByTestId("header-cart-count");
    this.balance = page.getByTestId("header-balance");
    this.username = page.getByTestId("header-username");
    this.logout = page.getByTestId("header-logout");
  }
}
