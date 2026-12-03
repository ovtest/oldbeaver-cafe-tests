import type { Locator, Page } from "@playwright/test";

/** My orders (/orders): a table of the user's orders, newest first. */
export class OrdersPage {
  readonly count: Locator;
  readonly rows: Locator;

  constructor(private readonly page: Page) {
    this.count = page.getByTestId("orders-count");
    // Each row's test ID ends with the order number: order-row-12
    this.rows = page.getByTestId(/^order-row-\d+$/);
  }

  async goto() {
    await this.page.goto("/orders");
  }

  /** The row of one order, found by its number. */
  row(orderId: number) {
    const row = this.page.getByTestId(`order-row-${orderId}`);
    return {
      row,
      link: row.getByTestId("order-row-link"),
      date: row.getByTestId("order-row-date"),
      delivery: row.getByTestId("order-row-delivery"),
      items: row.getByTestId("order-row-items"),
      total: row.getByTestId("order-row-total"),
    };
  }
}
