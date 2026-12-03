import type { Locator, Page } from "@playwright/test";

/** Order details (/orders/<id>), also the confirmation page right after paying. */
export class OrderPage {
  readonly title: Locator;
  readonly number: Locator;
  readonly date: Locator;
  readonly delivery: Locator;
  readonly total: Locator;
  readonly balanceAfter: Locator;
  readonly items: Locator;
  readonly notFound: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId("page-title");
    this.number = page.getByTestId("order-number");
    this.date = page.getByTestId("order-date");
    this.delivery = page.getByTestId("order-delivery");
    this.total = page.getByTestId("order-total");
    this.balanceAfter = page.getByTestId("order-balance-after");
    // The rows of the items table. (A test ID pattern like /^order-item-/ would also match the cells,
    // e.g. order-item-name, so the rows are found through the table instead.)
    this.items = page.getByTestId("order-items").locator("tbody tr");
    this.notFound = page.getByTestId("order-not-found");
  }

  async goto(id: number | string) {
    await this.page.goto(`/orders/${id}`);
  }

  /** One line of the items table, found by the dish id (e.g. "wood-chips"). */
  item(productId: string) {
    const row = this.page.getByTestId(`order-item-${productId}`);
    return {
      row,
      name: row.getByTestId("order-item-name"),
      price: row.getByTestId("order-item-price"),
      quantity: row.getByTestId("order-item-quantity"),
      total: row.getByTestId("order-item-total"),
    };
  }
}
