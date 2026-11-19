import { expect, test } from "@playwright/test";
import { LoginPage, SignupPage } from "../src/pages/auth-pages";
import { errorOf } from "../src/store-api";

// Log in, log out and username rules.
//
// These tests start LOGGED OUT and log in themselves, so they get their own session.
// Logging out then ends only that session; the shared session the other tests use is untouched.
//
// Sign-up is used ONLY with names the store must reject, so no account is ever created
// (the store has a user limit). Each test checks afterwards that the name doesn't exist.

const USERNAME = process.env.STORE_USERNAME ?? "";

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("log in and log out", () => {
  test("log in through the page", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitName(USERNAME);

    await expect(page).toHaveURL(/\/$/);
    await expect(login.header.username).toHaveText(new RegExp(`^${USERNAME}$`, "i"));
  });

  test("capitals in the username don't matter", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitName(USERNAME.toUpperCase());

    await expect(login.header.username).toHaveText(new RegExp(`^${USERNAME}$`, "i"));
  });

  test("an unknown username shows an error with a Sign up link", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitName("NoSuchBeaver404");

    await expect(login.error).toContainText("No beaver with this username.");
    await expect(login.signupLink).toHaveAttribute("href", "/signup");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("an empty username shows an error", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitName("");

    await expect(login.error).toHaveAttribute("data-error-code", "USERNAME_INVALID");
    await expect(login.header.login).toBeVisible();
  });

  test("after logging in you return to the page you wanted", async ({ page }) => {
    await page.goto("/cart");
    await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);

    await new LoginPage(page).submitName(USERNAME);
    await expect(page).toHaveURL(/\/cart$/);
    // Not getByTestId("page-title"): after moving between pages in the app, the previous page
    // (here: Log in) stays in the page, hidden. Role locators skip hidden elements.
    await expect(page.getByRole("heading", { level: 1, name: "Your cart" })).toBeVisible();
  });

  test("log out ends the session", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.submitName(USERNAME);
    await expect(login.header.username).toBeVisible();

    await login.header.logout.click();

    await expect(login.header.login).toBeVisible();
    await expect(login.header.signup).toBeVisible();
    await page.goto("/cart");
    await expect(page).toHaveURL(/\/login\?next=%2Fcart$/);
  });
});

test.describe("username rules (sign-up must refuse, nothing gets created)", () => {
  // Allowed: 3–20 letters A–Z / a–z and digits 0–9. Everything below breaks that rule.
  const invalidNames = [
    { name: "<>", why: "angle brackets" },
    { name: "<script>alert(1)</script>", why: "HTML/script" },
    { name: "' OR 1=1 --", why: "SQL-like text" },
    { name: "anna!", why: "punctuation" },
    { name: "an na", why: "a space inside" },
    { name: "Björn", why: "a letter outside A–Z" },
    { name: "ab", why: "too short (2)" },
    { name: "a".repeat(21), why: "too long (21)" },
  ];

  for (const { name, why } of invalidNames) {
    test(`refuses ${why}: ${JSON.stringify(name)}`, async ({ page, request }) => {
      const signup = new SignupPage(page);
      await signup.goto();
      await signup.submitName(name);

      await expect(signup.error).toHaveText("Username must be 3–20 characters, letters and digits only.");
      await expect(page).toHaveURL(/\/signup$/);
      await expect(signup.header.login).toBeVisible(); // still logged out

      // ...and no such account exists.
      const res = await request.post("/api/auth/login", { data: { username: name } });
      expect((await errorOf(res)).code).toBe("USER_NOT_FOUND");
    });
  }

  test("shows what you typed as plain text, never as HTML", async ({ page }) => {
    const signup = new SignupPage(page);
    await signup.goto();
    await signup.submitName("<b>bold</b>");

    await expect(signup.error).toBeVisible();
    await expect(signup.username).toHaveValue("<b>bold</b>");
    await expect(page.locator("main b", { hasText: "bold" })).toHaveCount(0);
  });

  for (const name of ["SuperAdmin", "rootBeaver", "OLDBEAVER"]) {
    test(`refuses names with reserved words: ${name}`, async ({ page }) => {
      const signup = new SignupPage(page);
      await signup.goto();
      await signup.submitName(name);

      await expect(signup.error).toHaveText("This username isn't allowed. Please choose another one.");
    });
  }

  test("refuses a name that's already taken, ignoring capitals", async ({ page }) => {
    const signup = new SignupPage(page);
    await signup.goto();
    await signup.submitName(USERNAME.toUpperCase());

    await expect(signup.error).toHaveText("This username is already taken.");
  });

  test("the API gives the same answers", async ({ request }) => {
    const bad = await request.post("/api/auth/signup", { data: { username: "<>" } });
    expect(bad.status()).toBe(400);
    expect((await errorOf(bad)).code).toBe("USERNAME_INVALID");

    const taken = await request.post("/api/auth/signup", { data: { username: USERNAME } });
    expect(taken.status()).toBe(409);
    expect((await errorOf(taken)).code).toBe("USERNAME_TAKEN");

    const unknown = await request.post("/api/auth/login", { data: { username: "NoSuchBeaver404" } });
    expect(unknown.status()).toBe(404);
    expect((await errorOf(unknown)).code).toBe("USER_NOT_FOUND");
  });
});
