import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Beaver kids menu (/kids-menu): the locator challenge page. It has NO data-testid,
 * so everything is found the way a user finds it: by role, label and text.
 */
export class KidsMenuPage {
  readonly heading: Locator;
  readonly dishes: Locator;
  readonly count: Locator;
  readonly sort: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Beaver kids menu" });
    this.dishes = page.getByRole("list", { name: "Dishes" }).getByRole("listitem");
    this.count = page.getByRole("main").getByRole("status").first();
    this.sort = page.getByLabel("Sort by");
  }

  async goto() {
    await this.page.goto("/kids-menu");
    await expect(this.heading).toBeVisible();
    await expect(this.dishes.first()).toBeVisible();
  }

  /** One dish card, found by its name. */
  dish(name: string): Locator {
    return this.page.getByRole("article", { name });
  }

  dishNames(): Locator {
    return this.dishes.getByRole("heading", { level: 2 });
  }

  async add(name: string, { quantity = 1, parentAuthorization = false } = {}) {
    const card = this.dish(name);
    await card.getByLabel("Quantity").fill(String(quantity));
    if (parentAuthorization) await card.getByLabel("Parent authorization").check();
    await card.getByRole("button", { name: "Add to cart" }).click();
  }
}
