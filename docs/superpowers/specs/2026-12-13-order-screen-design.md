# Mom's order screen (design)

## Why
Mom runs orders from her phone, in English, and books each delivery on Porter herself.
Today's admin page shows only name, phone and total, and is built around stock and settings.

## Goals
- Opens to orders that still need work, newest first, as large cards: order number, time, total,
  name, phone, address and PIN, items (Dabba contents included), preferred date.
- Buttons: Call, WhatsApp, Copy for Porter (name, phone, address, PIN).
- One next step per card: Payment received → Packed → Sent. Cancel only before payment (confirm first).
- Two lists: "To do" and "Done" (sent, cancelled, expired).
- Refreshes itself every minute and when she returns to it.
- Signs in once per phone and stays signed in; a Sign out button remains.
- Checkout accepts only PIN 400001-400104 (Mumbai) and 400601-400615 (Thane city),
  checked on the server and in the page, with a clear message.

## Not now
Porter integration, new-order notifications (she still gets the customer's WhatsApp), Hindi,
refunds or cancelling after payment, separate logins, changing prices from this screen.

## Approaches
1. New orders screen (chosen): little to learn. More work.
2. Add fields to the current admin page: quicker, but keeps product codes, settings and history in her way.

## How (builder's calls)
- `/admin/` becomes the order screen. The current page moves to `/admin/manage/` (prices, stock,
  settings, history) without its order list.
- Orders gain `packed_at` and `sent_at` columns (added by the existing migration step). Payment still
  uses the current paid step, so stock is deducted exactly once. Packed needs paid; Sent needs packed.
- The admin state reply includes each order's items. All orders still needing work are returned,
  not just the latest 50.
- Same ADMIN_TOKEN, kept on the phone. Risk: anyone holding the unlocked phone can open the orders.
- Customer text is escaped before display, as the current page does.

## Checks
Automated: PIN ranges at both edges; packed/sent order rules; items returned; old database upgrades.
By hand: a phone-size pass through one order from payment to sent.

## Before the real launch
Set ADMIN_TOKEN in Cloudflare. Confirm the PIN ranges against the India Post list.
