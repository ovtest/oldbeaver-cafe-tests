import type { Locator, Page } from "@playwright/test";

/** Customers review (/reviews): 6 read-only letters, each with a picture. */
export class ReviewsPage {
  readonly title: Locator;
  readonly reviews: Locator;
  readonly authors: Locator;
  readonly images: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId("page-title");
    this.reviews = page.getByTestId("review-list").locator("figure");
    this.authors = page.getByTestId("review-author");
    this.images = page.getByTestId("review-image");
  }

  async goto() {
    await this.page.goto("/reviews");
  }
}
