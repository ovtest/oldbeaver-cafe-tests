# Old Beaver's Cafe — sample Playwright tests

[![Tests](https://github.com/ovtest/oldbeaver-cafe-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/ovtest/oldbeaver-cafe-tests/actions/workflows/tests.yml)

A starter test suite for **[Old Beaver's Cafe](https://cafe.oldbeaver.com)**, a pretend online cafe built for practising manual and automated testing. Copy it, run it, add your own tests and try to break the store.

**The latest passing test run:** [the Playwright report](https://ovtest.github.io/oldbeaver-cafe-tests/), every test with its steps and timing (the store user's name is replaced with `test-user`).

## What's inside
| Folder / file | Contents |
|---|---|
| `specs/smoke.spec.ts` | Is the store alive? Home page, header, 404, login redirect |
| `specs/auth.spec.ts` | Log in, log out, return address, and username rules (forbidden characters, length, reserved words, taken). Sign-up is only tried with names that must be refused, so no account is created |
| `specs/menu.spec.ts` | Menus, every sort order on both menus, Coming soon, the Cabbage Tree rule |
| `specs/cart.spec.ts` | Add to cart, totals, quantity changes, invalid quantities, empty cart |
| `specs/checkout.spec.ts` | Paying, farm-only dishes (cake, Cabbage Tree, mixed carts), not enough coins, the 100.00 BC order limit, and edge cases: double-click Pay, two payments at once, the cart changed in another tab, wrong delivery values |
| `specs/wallet.spec.ts` | Wallet page: full wallet, payment history, Refill to 100.00 BC, `WALLET_FULL` |
| `specs/orders.spec.ts` | My orders list, order details, Order not found |
| `specs/pages.spec.ts` | Header (current-page marking, links, logged in and out), footer, Reviews (pictures really load), About |
| `specs/api.spec.ts` | Business rules through the JSON API, and which calls need a login |
| `src/pages/` | Page objects, one class per page |
| `src/store-api.ts` | Helper for the store's API, used to prepare test data quickly |
| `src/fixtures.ts` | Gives every test the page objects, and resets the cart and wallet first |
| `src/auth.setup.ts` | Logs in once and saves the session for all tests |

## Set up
Needs Node.js 20 or newer.

1. **Sign up once by hand** on the store's [Sign up page](https://cafe.oldbeaver.com/signup) and pick a username. The tests never create accounts themselves: the store has a user limit.
2. Copy `.env.example` to `.env` and fill in the store address and your username:
   ```
   BASE_URL=https://cafe.oldbeaver.com
   STORE_USERNAME=YourName
   ```
3. Install and run:
   ```bash
   npm install
   npx playwright install chromium
   npm test
   ```

Other commands:

| Command | What it does |
|---|---|
| `npm run test:ui` | Playwright's UI mode: pick tests, watch them run, time-travel through steps |
| `npm run test:headed` | Run with a visible browser |
| `npm run report` | Open the HTML report of the last run |
| `npm run typecheck` | Check TypeScript types |

## Run on GitHub (GitHub Actions)
[`.github/workflows/tests.yml`](.github/workflows/tests.yml) runs the suite on GitHub's computers when you press **Run workflow** on the Actions tab. There are no scheduled runs: the cafe runs on its owner's computer and isn't always on. The run first checks that the cafe answers, and stops with a clear message if it doesn't. The badge at the top shows the last result.

To use it in your own copy:
1. Sign up on the store by hand, as above.
2. In your repo: **Settings → Secrets and variables → Actions → New repository secret**, name `STORE_USERNAME`, value your username.
3. Open the **Actions** tab and run **Tests**.

The HTML report of each run, with screenshots of failed tests, is under **Artifacts** on the run's page. When every test passed, a cleaned copy also goes to this repo's GitHub Pages site (the link at the top); in your own copy, turn that on under **Settings → Pages → Source: GitHub Actions** and change the repository name in the workflow. Runs never overlap, because they share one store user. Don't run the suite on your own computer while a GitHub run is going, for the same reason.

## Good to know
- **One user, one cart.** All tests use your user, so they run one at a time (`workers: 1`). Each test empties the cart and refills the wallet before it starts. Don't shop with the same user while the tests run.
- **Sign up has a short "I'm human" check**, and one network can create only a few accounts per hour. That's why the tests log in with your hand-made account instead of signing up.
- **The weekly cleanup deletes all accounts** (Sunday 00:00 UTC). If the tests suddenly say the login failed, sign up again.
- **The kids menu has no `data-testid`** on purpose. Its tests find elements by role, label and text, the way Playwright recommends. Compare `src/pages/menu-page.ts` (test IDs) with `src/pages/kids-menu-page.ts` (no test IDs).
- **Previous pages stay in the page, hidden.** When you move between pages inside the store (clicking links, logging in), the page you came from is kept hidden in the HTML, so going back is instant. A locator such as `getByTestId("page-title")` can then match two elements, the visible one and the hidden one, and Playwright stops with a "strict mode violation". Prefer role locators (`getByRole("heading", { name: "Your cart" })`), which skip hidden elements, or add `.filter({ visible: true })`.
- **Money in the API is in cents:** `1250` means 12.50 BC.
- **Please keep runs gentle.** The store is shared by everyone. Run the suite now and then, not in a tight loop, and don't run many copies at once.

## Ideas for your own tests
- Check that one user can't open another user's order (you'll need a second account).
- Try the 10-per-dish limit from the menu page instead of the API.
- Mobile: run the suite with `devices["Pixel 7"]`.
- Other browsers: add Firefox and WebKit projects to `playwright.config.ts`. Does anything behave differently?
- Accessibility: scan each page with `@axe-core/playwright`.
- Visual checks: compare page screenshots with `toHaveScreenshot()`.

## Found a bug?
Great, that's the point! Please open an issue in this repo with the **Bug report** form: steps, what you expected, what happened, and a screenshot if you can.

Found a security problem? Please don't post it in a public issue. Send a private LinkedIn message to the person who shared the cafe instead.

## License
MIT, see [LICENSE](LICENSE). Copy it, change it, use it for your own practice or portfolio.
