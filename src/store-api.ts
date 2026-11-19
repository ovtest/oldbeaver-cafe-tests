import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";

// Thin wrapper around the store's JSON API (see the store's docs/SPEC.md, section 7).
// Used to prepare test data quickly; the UI tests then check what a user sees.

export type CartLine = {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
  lineTotalCents: number;
  farmOnly: boolean;
};
export type Cart = { lines: CartLine[]; itemCount: number; totalCents: number };
export type ApiError = { code: string; message: string };

export class StoreApi {
  constructor(private readonly request: APIRequestContext) {}

  async login(username: string): Promise<APIResponse> {
    return this.request.post("/api/auth/login", { data: { username } });
  }

  async me() {
    const res = await this.request.get("/api/me");
    expect(res.status(), "GET /api/me (are you logged in?)").toBe(200);
    return (await res.json()).user as { username: string; balanceCents: number; cartCount: number };
  }

  async getCart(): Promise<Cart> {
    const res = await this.request.get("/api/cart");
    expect(res.status(), "GET /api/cart").toBe(200);
    return (await res.json()).cart;
  }

  /** Raw call, so tests can check error responses too. */
  async addToCart(productId: string, quantity: number | string, parentAuthorization?: boolean) {
    return this.request.post("/api/cart/items", { data: { productId, quantity, parentAuthorization } });
  }

  /** Raw call, so tests can check error responses too. */
  async checkout(delivery: "cafe" | "farm" = "cafe") {
    return this.request.post("/api/checkout", { data: { delivery } });
  }

  /** Spends coins so the wallet ends up with less than 100.00 BC (for "not enough coins" tests). */
  async spend(productId: string, quantity: number): Promise<void> {
    await this.addToCart(productId, quantity);
    const res = await this.checkout();
    expect(res.status(), "POST /api/checkout").toBe(201);
  }

  async emptyCart(): Promise<void> {
    for (const line of (await this.getCart()).lines) {
      const res = await this.request.delete(`/api/cart/items/${line.productId}`);
      expect(res.status(), `remove ${line.productId}`).toBe(200);
    }
  }

  /** Tops the wallet up to 100.00 BC (does nothing when it's already full). */
  async fillWallet(): Promise<void> {
    const res = await this.request.post("/api/wallet/refill");
    expect([200, 400], "POST /api/wallet/refill").toContain(res.status());
  }

  /** Clean starting point for a test: empty cart, full wallet. */
  async resetUserState(): Promise<void> {
    await this.emptyCart();
    await this.fillWallet();
  }
}

/** Reads `{ error: { code, message } }` from a failed API response. */
export async function errorOf(res: APIResponse): Promise<ApiError> {
  return (await res.json()).error;
}

/** 1598 -> "15.98 BC", the way the store shows money. */
export function bc(cents: number): string {
  return `${(cents / 100).toFixed(2)} BC`;
}
