import { expect, test } from "../src/fixtures";

// Pages and parts that every visitor sees: the header, the footer, Reviews and About.
// These don't change the user's data, so they don't need the `api` fixture.

const BUG_REPORT_URL = "https://github.com/ovtest/oldbeaver-cafe-tests/issues/new?template=bug_report.yml";

test.describe("header", () => {
  test("the demo banner says nothing is sold", async ({ header, page }) => {
    await page.goto("/");
    await expect(header.banner).toContainText("Demo store for practising testing. Nothing is sold");
  });

  // aria-current="page" marks the current page for screen readers (and for us). Exactly one link has it.
  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Beavers menu", path: "/menu" },
    { name: "Kids menu", path: "/kids-menu" },
    { name: "Reviews", path: "/reviews" },
    { name: "About", path: "/about" },
  ];
  for (const { name, path } of navLinks) {
    test(`"${name}" is marked as the current page on ${path}`, async ({ header, page }) => {
      await page.goto(path);

      await expect(header.navLink(name)).toHaveAttribute("aria-current", "page");
      await expect(header.nav.locator('[aria-current="page"]')).toHaveCount(1);
    });
  }

  test("menu links take you to their page", async ({ header, page }) => {
    await page.goto("/");

    await header.navLink("Reviews").click();

    await expect(page).toHaveURL(/\/reviews$/);
    await expect(header.navLink("Reviews")).toHaveAttribute("aria-current", "page");
    await expect(header.navLink("Home")).not.toHaveAttribute("aria-current", "page");
  });

  test("the logged-in header links to the cart, wallet and orders", async ({ api, header, page }) => {
    const me = await api.me(); // also resets the cart and the wallet
    await page.goto("/");

    await expect(header.username).toHaveText(me.username);
    // aria-label is what a screen reader says for the icon link.
    await expect(header.cart).toHaveAttribute("aria-label", "Cart, 0 items");
    await expect(header.wallet).toHaveAttribute("aria-label", "Wallet, 100.00 BC");

    await header.wallet.click();
    await expect(page).toHaveURL(/\/wallet$/);

    await header.orders.click();
    await expect(page).toHaveURL(/\/orders$/);
  });

  test.describe("logged out", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("shows Log in and Sign up, and no cart or wallet", async ({ header, page }) => {
      await page.goto("/");

      await expect(header.login).toBeVisible();
      await expect(header.signup).toBeVisible();
      await expect(header.cart).toHaveCount(0);
      await expect(header.wallet).toHaveCount(0);
      await expect(header.username).toHaveCount(0);
    });
  });
});

test.describe("footer", () => {
  // The footer is on every page, so one table checks it on a few different ones.
  for (const path of ["/", "/menu", "/kids-menu", "/about", "/no-such-page"]) {
    test(`is shown on ${path}`, async ({ page }) => {
      await page.goto(path);

      await expect(page.getByTestId("footer-demo-notice")).toHaveText("Demo store — nothing is sold.");
      await expect(page.getByTestId("footer-report-bug")).toBeVisible();
    });
  }

  // We don't click it: that would open GitHub, and then we'd be testing GitHub, not the cafe.
  // Checking where the link points and how it opens is enough.
  test("Report a bug opens the GitHub bug form in a new tab", async ({ page }) => {
    await page.goto("/");
    const link = page.getByTestId("footer-report-bug");

    await expect(link).toHaveAttribute("href", BUG_REPORT_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    // The hidden text tells screen-reader users that a new tab opens.
    await expect(link).toHaveAccessibleName("Report a bug (opens GitHub in a new tab)");
  });

  test("Details jumps to the cleanup rules on the About page", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("footer-cleanup-link").click();

    await expect(page).toHaveURL(/\/about#cleanup$/);
    await expect(page.getByTestId("about-cleanup")).toBeInViewport();
  });
});

test.describe("reviews", () => {
  test("shows the 6 letters, each with its author", async ({ reviewsPage }) => {
    await reviewsPage.goto();

    await expect(reviewsPage.title).toHaveText("Our customers review");
    await expect(reviewsPage.reviews).toHaveCount(6);
    await expect(reviewsPage.authors).toHaveText([
      "— An allergic beaver",
      "— Two sisters",
      "— A young beaver (don't tell Mom)",
      "— A disappointed visitor",
      "— The one under the kitchen counter",
      "— Mom Magdalina, The Hamster",
    ]);
  });

  test("every picture really loads and has a description", async ({ reviewsPage }) => {
    await reviewsPage.goto();
    await expect(reviewsPage.images).toHaveCount(6);

    for (const image of await reviewsPage.images.all()) {
      await expect(image).toHaveAttribute("alt", /^Picture sent by /);
      // A broken picture still exists in the page, so "visible" isn't enough. A loaded picture has a real
      // width; a broken one has 0. The page loads pictures lazily, so scroll to each one first.
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
  });
});

test.describe("about", () => {
  test("explains the weekly cleanup", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByTestId("about-cleanup")).toContainText("Every Sunday at 00:00 UTC all accounts");
  });

  test("links to the bug form and asks for security problems privately", async ({ page }) => {
    await page.goto("/about");

    const link = page.getByTestId("about-report-bug-link");
    await expect(link).toHaveAttribute("href", BUG_REPORT_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(page.getByTestId("about-security-report")).toContainText("Send a private LinkedIn message");
  });
});
