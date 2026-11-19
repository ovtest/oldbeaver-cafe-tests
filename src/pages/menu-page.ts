import { expect, type Locator, type Page } from "@playwright/test";
import { Header } from "./header";

/** Beavers menu (/menu). Every element has a data-testid, so locators are simple. */
export class MenuPage {
  readonly header: Header;
  readonly cards: Locator;
  readonly names: Locator;
  readonly sort: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.cards = page.getByTestId("product-list").locator("article");
    this.names = page.getByTestId("product-name");
    this.sort = page.getByTestId("sort-select");
  }

  async goto(sort?: string) {
    await this.page.goto(sort ? `/menu?sort=${sort}` : "/menu");
    await expect(this.cards.first()).toBeVisible();
  }

  card(productId: string): Locator {
    return this.page.getByTestId(`product-card-${productId}`);
  }

  async add(productId: string, quantity = 1) {
    const card = this.card(productId);
    await card.getByTestId("quantity-input").fill(String(quantity));
    await card.getByTestId("add-to-cart").click();
  }

  message(productId: string): Locator {
    return this.card(productId).getByTestId("add-to-cart-message");
  }

  error(productId: string): Locator {
    return this.card(productId).getByTestId("add-to-cart-error");
  }
}
