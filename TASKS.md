# Daily Horoscope — V2 Engineering & Product Task Tracker

Generated from [horoscope-app-product-review-and-roadmap.md](./horoscope-app-product-review-and-roadmap.md) + Gen-Z AI Personalization requirements.

---

## Milestone 1: P0 Trust, UX, Layout & Accessibility Fixes (Immediate)

- [ ] **T1 (P0) — Remove internal API names & raw exceptions from user-facing UI**
  - Remove `"Live · FreeHoroscopeAPI"`, `"Cached · FreeHoroscopeAPI"`, and `"Primary API: FreeHoroscopeAPI..."` from `HoroscopeCard` and `ProfileScreen`.
  - Replace raw error strings with human-friendly copy (`"We couldn't load your reading. Check your connection and try again."`).
  - Move `"Clear Cached Readings"` into a Troubleshooting section and add an **About & Attribution** section with `"Powered by FreeHoroscopeAPI"`.
- [ ] **T2 (P0) — Replace misleading `"Live"` / `"Cached"` labels with honest freshness indicators**
  - Show `"Updated today at <time>"` or `"Showing your last saved reading"` instead of `"Live"`.
- [ ] **T3 (P0) — Fix Explore detail UX on Web & Mobile**
  - Ensure tapping a sign opens a clean detail view/modal scrolled to top with a clear Close/Back button (fixing clipped/unreachable scroll on Web).
- [ ] **T4 (P0) — Center Web layout with max-width (`480–520px`)**
  - Prevent cards from stretching across wide desktop screens (`945px+`).
- [ ] **T5 (P0) — Start Onboarding with an empty Date of Birth field**
  - Do not pre-fill `1998-06-15` or show `"Detected Sign: Gemini"` before the user picks a date.
- [ ] **T6 (P0) — Accessibility & WCAG AA Contrast Fixes**
  - Add `accessibilityRole="button"` / `accessibilityLabel` on all interactive elements.
  - Ensure minimum `44x44` touch targets.
  - Upgrade muted text (`#737CA3`) to `#9DA6CE`+ so contrast meets `>= 4.5:1`.
- [ ] **T7 (P1) — Skeleton loaders & human Weekly date labels**
  - Replace plain `"Refreshing..."` text with subtle skeleton/loading shimmer.
  - Format Weekly date labels cleanly (e.g., `"Week of Nov 30 – Dec 6"` instead of raw `2026-11-30`).
- [ ] **T8 (P1) — Web SEO & PWA Metadata**
  - Add meta description, `robots.txt`, `sitemap.xml`, and `manifest.json` in `public/`.

---

## Milestone 2: Gen-Z AI Interpreter & "Real Evidence" Engine

- [ ] **T9 (P0) — Create Vercel Serverless Proxy (`/api/ai-horoscope.ts`)**
  - Keep AI API keys (`GROQ_API_KEY` or `GEMINI_API_KEY`) strictly on the server—never in the client bundle.
  - Fetch real astrological context (live horoscope + planetary/moon data when available + user's Sun Sign, Life Path, Name Destiny).
- [ ] **T10 (P0) — Gen-Z Prompting with Puns & Real Evidence ("Why This Hits")**
  - System prompt produces:
    1. **TL;DR / Vibe Check** (Gen-Z tone, relatable, zero cringe filler).
    2. **Cosmic Pun** (one clever pun tied to their sign/element).
    3. **Real Evidence ("The Receipts")** — cites actual date, Sun Sign element/ruling planet, Life Path/Destiny numbers, and live API themes (strictly grounded—no fabricated transits).
    4. **Structured Sections:** Love, Career/Hustle, Money, Wellness, and 1 Concrete Move.
- [ ] **T11 (P1) — Interactive "Ask the Stars" Gen-Z Q&A**
  - Let users ask a quick question (e.g., *"Should I send that text?"*, *"Career move today?"*) and get a Gen-Z reply backed by their real astrological + numerology data.
- [ ] **T12 (P1) — Guardrails & Accuracy Feedback**
  - Enforce non-medical, non-financial, non-fatalistic guardrails + entertainment disclaimer.
  - Add `"Did this hit today?"` (`Yes` / `Kinda` / `Nope`) feedback buttons.

---

## Milestone 3: Deep Personalization (Birth Chart & Accounts)

- [ ] **T13 — Add Birth Time (optional) & Birth Place (geocoded timezone/coords)**
- [ ] **T14 — Full Natal Chart (Sun, Moon, Rising) & Transit Explanations**
- [ ] **T15 — Anonymous-first Accounts & Cloud Sync (Supabase)**

---

## Milestone 4: Growth, Monetization & Google Play Launch

- [ ] **T16 — Analytics (PostHog) & Crash Reporting (Sentry)**
- [ ] **T17 — Daily Push Notifications & Shareable Vibe Cards**
- [ ] **T18 — Subscriptions & Paywall (RevenueCat + Google Play Billing)**
- [ ] **T19 — Google Play Console 14-day Closed Test (12+ testers) & Android 16 (API 36) `.aab` release**
