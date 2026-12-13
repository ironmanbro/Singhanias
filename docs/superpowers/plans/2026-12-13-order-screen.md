# Order Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone screen where Mom works each order from payment to sent, and checkout limited to Mumbai and Thane.

**Architecture:** Same static site and Worker. Two timestamp columns record packed and sent; `status` is unchanged, so stock logic is untouched. `/admin/` becomes the order screen; today's page moves to `/admin/manage/`.

**Tech Stack:** Vanilla HTML/JS, Tailwind 3.4, Cloudflare Workers + D1, `node --test` with Miniflare.

**Spec:** docs/superpowers/specs/2026-12-13-order-screen-design.md

## Global Constraints
- PINs allowed: 400001-400104 and 400601-400615, inclusive. Nothing else.
- English only on the admin screens. No new dependencies. Buttons at least 44px high.
- All customer text is HTML-escaped before display.
- Pushing to `main` deploys. Do not push until the user says so.
- Run tests from a short path on Windows (long paths crash Node).

## Review Focus
1. A button tapped twice: the second tap changes nothing and stock is deducted once.
2. "Payment received" on an order that has just expired: she is told it expired, not "done".
3. Network drops on her phone: the list stays on screen with an error; she is not signed out (only a 401 signs out).
4. An old order (no preferred date, has a gift message, no packed/sent): it still renders, gift message shown.
5. Orders paid before this change: they appear in To do as paid, awaiting Packed. She can clear them with Packed then Sent.

---

### Task 1: Mumbai and Thane PIN limit
**Files:** Modify `worker/src/core.js` (validateCustomer), `index.html` (checkout check and `errPin`), `tests/api.test.mjs`
**Interfaces:** Produces `export const servesPin = pin => boolean` in `core.js`.

- [ ] Failing test `only Mumbai and Thane PINs can order`: `servesPin` true for 400001, 400104, 400601, 400615; false for 400000, 400105, 400600, 400616, 400703, 302001, "40009". A POST /api/orders with pin 400703 returns 400 with an `errors.pin`.
- [ ] Run `npm test`, expect that test to fail.
- [ ] Implement. Server message: `We deliver only in Mumbai and Thane for now`. In `index.html` use the same ranges and set `errPin` to `['We deliver only in Mumbai and Thane for now', 'अभी हम सिर्फ़ मुंबई और ठाणे में डिलीवरी करते हैं']`.
- [ ] Change "Shipped from Rajasthan" in `index.html` (English and `data-hi`) to "Delivered in Mumbai & Thane".
- [ ] `npm test` passes. Commit `feat: deliver only in Mumbai and Thane`.

### Task 2: Packed and sent on the server
**Files:** Modify `worker/src/bootstrap.js` (SCHEMA, COLUMN_MIGRATIONS), `worker/src/index.js` (admin), `tests/api.test.mjs`
**Interfaces:** Produces
- `orders.packed_at TEXT`, `orders.sent_at TEXT`
- `POST /api/admin/orders/:id/packed|sent` → `{ order_id, changed }`; 409 `not_paid` (packing an unpaid order), 409 `not_packed` (sending before packed), 404 `order_not_found`
- `GET /api/admin/state` orders: add `packed_at`, `sent_at`, `items: [{ dabba_no, product_name, label, qty, weight_g }]`. Returns every order with status `pending`, or `paid` with `sent_at IS NULL`, plus the latest 50 others; newest first.

- [ ] Failing tests: `packed then sent, in order` (packed before paid → 409 not_paid; sent before packed → 409 not_packed; repeat packed → changed false, timestamp unchanged; unknown id → 404); `state lists dabba and loose items`; `unfinished orders are never cut off by the 50 limit` (insert 51 sent orders newer than one pending). Extend the old-database migration test to assert both columns exist.
- [ ] `npm test`, expect failures.
- [ ] Implement. Each step is one conditional UPDATE (`... WHERE id = ? AND packed_at IS NULL AND status = 'paid'`), then read the row to choose the reply.
- [ ] `npm test` passes. Commit `feat: record packed and sent orders`.

### Task 3: Order screen
**Files:** Move `admin/index.html` + `admin/admin.js` to `admin/manage/` (fix script path, remove the Recent orders section and its handlers, add a link back to `/admin/`). Create `admin/index.html`, `admin/orders.js`. Test `tests/orders-screen.test.mjs`; add it to the `test` script in `package.json`.
**Interfaces:** Consumes Task 2's API. `orders.js` exposes on `globalThis.OrderView`: `nextStep(order) → 'paid'|'packed'|'sent'|null`, `porterText(customer) → "name\nphone\naddress, pin"`, `cardHtml(order) → string`. DOM code runs only when `typeof document !== 'undefined'`.

- [ ] Failing tests (import the file, use `globalThis.OrderView`): nextStep for pending → 'paid', paid → 'packed', paid+packed_at → 'sent', sent/cancelled/expired → null; porterText exact three lines; cardHtml escapes `<img onerror>` in name and address, shows every item with qty, shows gift when present, omits date when empty.
- [ ] Run, expect fail.
- [ ] Implement. Card: order id, time (en-IN), ₹ total, status word, name, phone, address + PIN, items grouped "Dabba 1" / loose, date, gift. Links `tel:<phone>` and `https://wa.me/91<phone>`; button `Copy for Porter` (`navigator.clipboard.writeText`, show "Copied"). Step labels `Payment received`, `Packed`, `Sent`. `Cancel order` only when pending, with `confirm()`. Tabs `To do` / `Done`. Disable the button while its request runs; if `paid` returns status `expired`, say "This order expired. Ask the customer to order again."
- [ ] Sign-in: same token box as today, stored in `localStorage` key `singhanias_admin` (use it in `manage/` too); Sign out removes it; only a 401 signs out. Reload every 60s and on `visibilitychange`.
- [ ] `npm test` passes; `npm run build:css`. Commit `feat: phone order screen`.

### Task 4: Phone check
- [ ] `npx wrangler dev --local` with `.dev.vars` containing a throwaway `ADMIN_TOKEN=local-test`. At 390px: place an order in the shop, sign in, take it Payment received → Packed → Sent, check it lands in Done, reload stays signed in, `/admin/manage/` still saves a price. No sideways scroll, no console errors from our files. Screenshot for the user.

## Before launch (user)
Set `ADMIN_TOKEN` in Cloudflare. Check the PIN ranges against India Post.
