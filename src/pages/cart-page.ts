import type { Locator, Page } from "@playwright/test";
import { Header } from "./header";

/** Cart (/cart). */
export class CartPage {
  readonly header: Header;
  readonly lines: Locator;
  readonly total: Locator;
  readonly itemCount: Locator;
  readonly checkout: Locator;
  readonly empty: Locator;
  readonly continueMenu: Locator;
  readonly continueKidsMenu: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.lines = page.getByTestId("cart-lines").getByRole("listitem");
    this.total = page.getByTestId("cart-total");
    this.itemCount = page.getByTestId("cart-item-count");
    this.checkout = page.getByTestId("cart-checkout");
    this.empty = page.getByTestId("cart-empty");
    this.continueMenu = page.getByTestId("cart-continue-menu");
    this.continueKidsMenu = page.getByTestId("cart-continue-kids-menu");
  }

  async goto() {
    await this.page.goto("/cart");
  }

  line(productId: string): Locator {
    return this.page.getByTestId(`cart-line-${productId}`);
  }

  async setQuantity(productId: string, quantity: number | string) {
    const line = this.line(productId);
    await line.getByTestId("cart-line-quantity").fill(String(quantity));
    await line.getByTestId("cart-line-update").click();
  }

  async remove(productId: string) {
    await this.line(productId).getByTestId("cart-line-remove").click();
  }
}
