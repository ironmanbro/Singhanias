# Maa's Kitchen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Home page feels like Maa's kitchen: kitchen intro, opening dabba, touch-reactive snacks, and Mathu cross-sell hints.

**Architecture:** Extend existing `anim.js`/`anim.css`/`mascot.js`/`jhola.js`. New code lives in one new pair `kitchen.js`/`kitchen.css`, loaded at the end of `index.html`. No rewrite, no new dependencies.

**Tech Stack:** Static HTML, Tailwind 3.4.17, vanilla JS, Playwright UI tests (`tests/ui.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-29-maas-kitchen-design.md`

## Global Constraints

- Keep 42 API + 43 UI tests passing. Run only `node --test tests/ui.test.mjs` unless worker code changes (it should not).
- Hindi/English via `data-hi`; every new visible string needs both.
- `prefers-reduced-motion`: no intro animation, no lean, no steam; static dabba open.
- Tilt capped at 8deg. Intro max ~3s, tap to skip, once per session (`sessionStorage` key `sk_intro`, wrapped in try/catch).
- Pairing map: `swali→chakli`, `chakli→chivda`, `chivda→swali`.
- Add `./kitchen.js` to tailwind `content` if it uses Tailwind classes; rebuild with `npx tailwindcss -c tailwind.config.js -i input.css -o styles.css --minify`.
- Palette: maroon #641E2B, cream #F5EBDD, gold #B99A58, brown #3C3029.

## Review Focus

- Skip tap during intro: page scrollable at once, no stuck overlay.
- Reduced-motion user: no overlay blocks content.
- Intro already seen this session: no overlay on reload.
- Add last-pair product (all 3 already in jhola): no hint shown.
- Language toggle mid-hint: hint text updates or hides, no stale language.

---

### Task 1: Kitchen intro (grow the diya intro)

**Files:** Create `kitchen.js`, `kitchen.css`; Modify `index.html` (link css, script at end); Test `tests/ui.test.mjs`

**Interfaces:** Produces `window.Kitchen.skipIntro(): void`; overlay element `#kitchen-intro`, removed from DOM when done.

- [ ] **Step 1: Failing tests** — `kitchen intro shows once and skips on tap` (fresh context: `#kitchen-intro` visible; click it; expect gone within 500ms; reload: not present) and `reduced motion has no intro overlay` (`reducedMotion: 'reduce'` context: `#kitchen-intro` count 0).
- [ ] **Step 2: Run** `node --test --test-name-pattern="kitchen" tests/ui.test.mjs`; expect FAIL.
- [ ] **Step 3: Implement** `Kitchen.init()` in `kitchen.js`: build overlay (existing diya → stove, steam, tawa, Mathu line "Maa's rasoi mein swagat hai" with `data-hi`), auto-remove after ~3s, tap/Esc/keypress calls `skipIntro`. Reuse the current diya intro markup: find it in `index.html`/`anim.js` first and replace rather than stack two intros.
- [ ] **Step 4: Run tests; expect PASS.**
- [ ] **Step 5: Commit** `feat: kitchen intro`

### Task 2: Dabba lid opens, snacks spill into shop

**Files:** Modify `kitchen.js`, `kitchen.css`, `index.html` (wrapper `#dabba-open` above shop section); Test `tests/ui.test.mjs`

**Interfaces:** Produces `Kitchen.openDabba(): void` (idempotent), adds class `is-open` to `#dabba-open`.

- [ ] **Step 1: Failing test** — `dabba lid opens on scroll into view`: scroll `#dabba-open` into view, expect class `is-open`; with reduced motion expect `is-open` immediately.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement** with `IntersectionObserver` (threshold 0.4): lid rotates, 3 snack SVG/emoji-free shapes slide to the shop cards. Pure CSS transitions on `is-open`.
- [ ] **Step 4: Run; expect PASS.**
- [ ] **Step 5: Commit** `feat: opening dabba`

### Task 3: Touch-reactive cards, steam, time-of-day Mathu greeting

**Files:** Modify `kitchen.js`, `kitchen.css`; Test `tests/ui.test.mjs`

**Interfaces:** Produces `Kitchen.greeting(hour: number): {en: string, hi: string}` (morning <12 "chai time", afternoon <17, evening "snack time", night); uses `window.Mathu.say(en, hi, ms)`.

- [ ] **Step 1: Failing tests** — `greeting varies by hour` (call `Kitchen.greeting(8)` vs `(20)`, texts differ, both have `hi`); `card leans toward pointer` (move mouse over a shop card, its `style.transform` contains `rotate`, angle ≤ 8); no lean under reduced motion.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement** `pointermove`/`pointerleave` on shop cards (CSS vars `--tx`,`--ry`, clamp 8deg); steam wisps `translateY` from `scrollY` via `requestAnimationFrame` throttle; greet once after intro ends.
- [ ] **Step 4: Run; expect PASS.**
- [ ] **Step 5: Commit** `feat: touch and scroll reactions`

### Task 4: Mathu cross-sell after add-to-jhola

**Files:** Modify `kitchen.js`; Test `tests/ui.test.mjs`

**Interfaces:** Consumes `window.Jhola.add` (wrap, do not replace) and cart state (find how `index.html` reads cart; reuse). Produces `Kitchen.pairFor(id: string, cartIds: string[]): string|null`.

- [ ] **Step 1: Failing tests** — `pairFor('swali', [])` → `'chakli'`; `pairFor('swali', ['swali','chakli'])` → `null`-free of items already in cart (falls to unused pair or `null` if all three in cart); UI: add Swali, Mathu bubble mentions Chakli, tap bubble scrolls to Chakli card; switch language, bubble text matches language.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement** pairing per Global Constraints; hint via `Mathu.say`, bubble click scrolls to pair card; suppress when `pairFor` is null.
- [ ] **Step 4: Run; expect PASS.**
- [ ] **Step 5: Commit** `feat: pairing hint`

### Task 5: Animated icons, rebuild, full check, push

**Files:** Modify `index.html`, `kitchen.css`; rebuild `styles.css`

- [ ] **Step 1:** Fetch 3–4 free (MIT) icons via Magic Glyphs `search_icons`/`get_icon` (jhola, droplet, WhatsApp, warning); inline as SVG with hover/tap animation. If any is not free, keep existing icon.
- [ ] **Step 2:** Rebuild Tailwind; run `node --test tests/ui.test.mjs`; expect 43 + new pass, 0 fail.
- [ ] **Step 3:** Screenshot mobile (390px) and desktop; check intro, open dabba, hint.
- [ ] **Step 4:** Commit, push to `main` (auto-deploys; user pre-approved this flow).

---

Self-review: all spec goals map to tasks 1–5; non-goals untouched; names (`Kitchen.skipIntro`, `openDabba`, `greeting`, `pairFor`) consistent.
