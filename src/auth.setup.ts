import { expect, test as setup } from "@playwright/test";
import { AUTH_FILE } from "./constants";

// Runs once before the tests: logs in as STORE_USERNAME through the API and saves the
// session cookie, so every test starts logged in without going through the Log in page.
setup("log in as the store user", async ({ request }) => {
  const username = process.env.STORE_USERNAME?.trim();
  if (!username) {
    throw new Error(
      "STORE_USERNAME is not set. Sign up once on the store's Sign up page, then put the name in .env " +
        "(see .env.example).",
    );
  }

  const res = await request.post("/api/auth/login", { data: { username } });
  expect(
    res.status(),
    `Log in as "${username}" failed. Does this user exist? (Accounts are deleted in the weekly cleanup; sign up again.)`,
  ).toBe(200);

  await request.storageState({ path: AUTH_FILE });
});
