import type { Locator, Page } from "@playwright/test";
import { Header } from "./header";

/** Log in (/login) and Sign up (/signup) share the same form layout. */
class AuthPage {
  readonly header: Header;
  readonly username: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(
    protected readonly page: Page,
    private readonly mode: "login" | "signup",
  ) {
    this.header = new Header(page);
    this.username = page.getByTestId(`${mode}-username`);
    this.submit = page.getByTestId(`${mode}-submit`);
    this.error = page.getByTestId(`${mode}-error`);
  }

  async goto(next?: string) {
    await this.page.goto(next ? `/${this.mode}?next=${encodeURIComponent(next)}` : `/${this.mode}`);
  }

  async submitName(name: string) {
    await this.username.fill(name);
    await this.submit.click();
  }
}

export class LoginPage extends AuthPage {
  readonly signupLink: Locator;

  constructor(page: Page) {
    super(page, "login");
    this.signupLink = page.getByTestId("login-error-signup-link");
  }
}

export class SignupPage extends AuthPage {
  constructor(page: Page) {
    super(page, "signup");
  }
}
