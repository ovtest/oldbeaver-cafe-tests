import type { Locator, Page } from "@playwright/test";

/** Wallet (/wallet): balance, Refill button and the list of transactions (newest first). */
export class WalletPage {
  readonly balance: Locator;
  readonly refill: Locator;
  readonly fullNote: Locator;
  readonly refillMessage: Locator;
  readonly transactions: Locator;

  constructor(private readonly page: Page) {
    this.balance = page.getByTestId("wallet-balance");
    this.refill = page.getByTestId("wallet-refill");
    this.fullNote = page.getByTestId("wallet-full-note");
    this.refillMessage = page.getByTestId("wallet-refill-message");
    this.transactions = page.getByTestId("wallet-transaction");
  }

  async goto() {
    await this.page.goto("/wallet");
  }

  /** One row of the transactions table; 0 is the newest. */
  transaction(index: number) {
    const row = this.transactions.nth(index);
    return {
      row,
      description: row.getByTestId("wallet-transaction-description"),
      amount: row.getByTestId("wallet-transaction-amount"),
      balanceAfter: row.getByTestId("wallet-transaction-balance-after"),
    };
  }
}
