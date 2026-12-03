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
export type WalletTransaction = {
  id: number;
  type: "payment" | "refill";
  amountCents: number;
  balanceAfterCents: number;
  orderId: number | null;
  createdAt: string;
};
export type Wallet = { balanceCents: number; transactions: WalletTransaction[] };
export type OrderItem = { productId: string; name: string; priceCents: number; quantity: number; lineTotalCents: number };
export type Order = {
  id: number;
  delivery: "cafe" | "farm";
  totalCents: number;
  balanceAfterCents: number;
  createdAt: string;
  items: OrderItem[];
  itemCount: number;
};
export type OrderSummary = Pick<Order, "id" | "delivery" | "totalCents" | "itemCount" | "createdAt">;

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

  /**
   * Raw call, so tests can check error responses too. `delivery` is a plain string so tests can send wrong
   * values. `expectedTotalCents` is what the checkout page sends: the total the user saw (R10).
   */
  async checkout(delivery: string = "cafe", expectedTotalCents?: number) {
    return this.request.post("/api/checkout", { data: { delivery, expectedTotalCents } });
  }

  /** Fills the cart and pays; returns the new order. Use it to prepare orders quickly. */
  async placeOrder(lines: { productId: string; quantity: number }[], delivery: "cafe" | "farm" = "cafe"): Promise<Order> {
    for (const { productId, quantity } of lines) {
      const add = await this.addToCart(productId, quantity);
      expect(add.status(), `add ${productId}`).toBe(200);
    }
    const res = await this.checkout(delivery);
    expect(res.status(), "POST /api/checkout").toBe(201);
    return (await res.json()).order;
  }

  async getWallet(): Promise<Wallet> {
    const res = await this.request.get("/api/wallet");
    expect(res.status(), "GET /api/wallet").toBe(200);
    return (await res.json()).wallet;
  }

  /** Raw call, so tests can check the WALLET_FULL error too. */
  async refill() {
    return this.request.post("/api/wallet/refill");
  }

  async getOrders(): Promise<OrderSummary[]> {
    const res = await this.request.get("/api/orders");
    expect(res.status(), "GET /api/orders").toBe(200);
    return (await res.json()).orders;
  }

  /** Raw call, so tests can check ORDER_NOT_FOUND too. */
  async getOrder(id: number | string) {
    return this.request.get(`/api/orders/${id}`);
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
    const res = await this.refill();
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

/** "2026-11-18T21:25:34Z" -> "18 Nov 2026, 21:25 UTC", the way the store shows dates. */
export function storeDate(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  return `${date}, ${time} UTC`;
}
