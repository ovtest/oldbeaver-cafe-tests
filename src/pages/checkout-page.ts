import type { Locator, Page } from "@playwright/test";

/** Checkout (/checkout) and the order page it leads to. */
export class CheckoutPage {
  readonly total: Locator;
  readonly balance: Locator;
  readonly balanceAfter: Locator;
  readonly cafe: Locator;
  readonly farm: Locator;
  readonly pay: Locator;
  readonly error: Locator;

  // order page, after paying
  readonly confirmation: Locator;
  readonly orderNumber: Locator;
  readonly orderTotal: Locator;
  readonly orderDelivery: Locator;
  readonly orderBalanceAfter: Locator;

  constructor(private readonly page: Page) {
    this.total = page.getByTestId("checkout-total");
    this.balance = page.getByTestId("checkout-balance");
    this.balanceAfter = page.getByTestId("checkout-balance-after");
    this.cafe = page.getByTestId("delivery-cafe");
    this.farm = page.getByTestId("delivery-farm");
    this.pay = page.getByTestId("checkout-pay");
    this.error = page.getByTestId("checkout-error");

    this.confirmation = page.getByTestId("order-confirmation");
    this.orderNumber = page.getByTestId("order-number");
    this.orderTotal = page.getByTestId("order-total");
    this.orderDelivery = page.getByTestId("order-delivery");
    this.orderBalanceAfter = page.getByTestId("order-balance-after");
  }

  async goto() {
    await this.page.goto("/checkout");
  }
}
