# Daily Horoscope — V2 Engineering & Product Task Tracker

Generated from [horoscope-app-product-review-and-roadmap.md](./horoscope-app-product-review-and-roadmap.md) + Gen-Z AI Personalization requirements.

---

## Milestone 1: P0 Trust, UX, Layout & Accessibility Fixes (Completed)

- [x] **T1 (P0) — Remove internal API names & raw exceptions from user-facing UI**
- [x] **T2 (P0) — Replace misleading `"Live"` / `"Cached"` labels with honest freshness indicators**
- [x] **T3 (P0) — Fix Explore detail UX on Web & Mobile** (centered scrollable modal + scroll-to-top + Close button)
- [x] **T4 (P0) — Center Web layout with max-width (`520px`)**
- [x] **T5 (P0) — Start Onboarding with an empty Date of Birth field**
- [x] **T6 (P0) — Accessibility & WCAG AA Contrast Fixes** (`accessibilityRole`, `accessibilityLabel`, `>= 44x44` targets, `#A0A9D1` muted text)
- [x] **T7 (P1) — Skeleton loaders & human Weekly date labels**
- [x] **T8 (P1) — Web SEO & PWA Metadata** (`public/robots.txt`, `public/manifest.json`)

---

## Milestone 2: AI Interpreter, Retention & Cloud Backend (Completed in Code)

- [x] **T9 (P0) — Create Vercel Serverless Proxy (`/api/ai-horoscope.ts`)**
- [x] **T10 (P0) — Subtle Witty Prompting with Puns, Real Evidence ("The Receipts"), and `name` + `bday` + `time` Inputs** (no explicit `"Gen-Z"` labels in UI/copy)
- [x] **T11 (P1) — Interactive "Ask the Stars" Q&A**
- [x] **T12 (P1) — Guardrails, Daily Streak, Reading/AI Counts & Accuracy Feedback**
- [x] **T13 (P0) — Supabase Auth, Encrypted Native Token Storage (`expo-secure-store`), Postgres RLS Schema & Account Deletion (`supabase/schema.sql`)**
- [x] **T13b (P1) — Optional Birth Time Input in Onboarding & Profile**

---

## Milestone 3: Deep Personalization (Completed)

- [x] **T15 — Real Natal Placements (Sun, Moon, Mercury, Venus, Mars) & Active Sky Transits from `dob` + `birthTime`** (via FreeHoroscopeAPI JPL DE421 `/api/v1/planetary-positions`)
- [x] **T16a — Vedic Chandra Kundli Chart (Sidereal/Lahiri), Dosha Checks (Mangal, Kaal Sarp, Sade Sati), and Health / Wealth / Obstacles**
- [x] **T16b — Mandatory Google & Email Registration Gate (`AuthScreen.tsx`) via Supabase Auth**
- [x] **T17 — Commercial Astrology API Proxy (`/api/commercial-horoscope.ts` for Navamsha / Prokerala) & Clean UI**
- [x] **T14 — Geocoded Birth Place Search (`BirthPlaceField.tsx`), Rising Sign (Ascendant), Moon Phase & Sign Compatibility Checker**

---

## Milestone 4: Growth, Monetization & Google Play Launch

- [x] **T16 — Analytics Funnel Event Logger (`analyticsService.ts` / PostHog-ready) & Shareable Daily Readings**
- [x] **T17a — Immersive Celestial UI: Glittering Starfield, Shooting Stars, Floating Glyphs, 12 Animated SVG Constellations, Expressive Planet/Element Icons & Active Dosha Solar Flare**
- [x] **T17c — Non-Blocking Guest Launch, Android/iOS Native Config (`eas.json`, `app.json`, Deep-Link OAuth)**
- [x] **T18a — Free vs. Plus Block Gating (Client API Gating + Server JWT/RLS Subscription Verification), Combo Bundles Store (`PaywallModal.tsx`), 15 Starter Cosmic Tokens (5/question), Coupon Checkout & Profile Membership Card**
- [x] **T17b — Daily Morning Push Notifications (`expo-notifications`), Home-Screen Widget Teaser Payload & Deep Link, +1 Daily Login Token & Streak Milestone Bonuses (3, 5, 7, 10, 15, 20...)**
- [x] **T18b — Payment Gateway Checkout API (`/api/create-checkout.ts` Stripe Checkout) & Coupon Support**
- [x] **T20 — 3-Slide Welcome Tour (`WelcomeScreen.tsx`), Sign-In-Before-Checkout Gate & Missing Time/Place Accuracy Notes**
- [x] **T21 — 4 Cosmic Nebula Themes (`ThemeContext.tsx`), Floating SVG Constellations, `ZodiacGlyph`, `Cinzel` + `Plus Jakarta Sans` Fonts, Astrolabe Icons & Dark Android Nav/Splash**
- [x] **T22 — Vedic/Western Chart Switch, Pictorial Planet Symbols Toggle, 5 Life Areas & Real-Data FOMO Dosha Teaser**
- [x] **T23 — Expanded Token Economy (24h Sign Compatibility Per-Pair Check + Plus Gender Polarity, 5-Token Dosha Reveal, 25-Token Theme Unlock, Dynamic Per-Sign Q&A Prompts)**
- [x] **T24 — Server-First Security (`api/_security.ts` Rate Limiting & CORS, `api/stripe-webhook.ts` HMAC, Postgres Anti-Tampering Trigger & Atomic RPCs, `vercel.json` Security Headers, `fetchWithTimeout` & 3-Tier Geocoding)**
- [x] **T25 — Deep Anti-Abuse Hardening (All-language `daily_readings` cache + rate limits, Stripe webhook idempotency & refund/cancel sync, per-user DB-backed Q&A throttling, strict input bounds & fail-closed auth, protected `referral_code` & `referred_by ON DELETE SET NULL`, theme double-charge guard, locked `rls_auto_enable`, `eas.json` preview dev-tools off, strict cloud-only unlocks, per-user referral state)**
- [x] **T26 — Real Server-Verified Coupon System (`public.coupons`, `public.coupon_redemptions`, non-stackable `validate_coupon_code` & server-only `record_coupon_redemption`, `PaywallModal.tsx` live discount UI, `api/create-checkout.ts` & `api/stripe-webhook.ts` integration)**
- [x] **T27 — Free Commercial Retention Tracking & Bot Protection (`public.analytics_events`, persistent `distinct_id` + PostHog `$identify`, 12 retention events, disposable-email bonus blocker, 8-char signup password rule, silent web honeypot, Web Cloudflare Turnstile widget)**
- [x] **T28 — ₹10 Launch Offer, Astrology-Only Q&A Guardrail & UI Consistency** (`pack_5` 5 Tokens = ₹10 / \$0.50 in `currency.ts`, `PaywallModal.tsx`, `api/create-checkout.ts`; client + server strict astrology-only filter in `astrologyScope.ts`, `ai-horoscope`; scoped locked-theme demo preview with inline unlock bar in `ProfileScreen.tsx`; LLM token caps & context trims; unified Dosha/Yoga/Life Area icons & 10/10 copy across 6 languages; removed `Monthly` pill in Ask 12-sign grid)
- [x] **T29 — AstroDrop Originals Character Cast & Dynamic Comic Renderer** (`PlanetCharacters.tsx` with 12 planets + `ME` + `✦ ASTROLOGER` sage, 13 moods, 9 hand poses & 7 dynamic leg poses; `CosmicComicPanel.tsx` supporting `POV`, `ME vs Sign`, `Astrologer vs Sign`, and `Planet Duo` formats, left→right / top→bottom reading order, continuous left speech-bubble tail + attached right tail, extended `point` arm, share watermark + `astrodrop-app.vercel.app` link)
- [x] **T30 — Full 2027 Meme Library & Compatibility Bank** (**4,745** unique 2027 daily comics seeded in Supabase `public.daily_memes`: `12 signs × 365` + `365 comic:general`; **48** live `2026-12-30` comics; **200** local score-reactive compatibility comics in `compatMemesBank.ts`; `daily-memes` Edge Function deployed live with `--no-verify-jwt`; resumable `scripts/seed-365-memes.mjs` seeder)
- [ ] **T19 — Google Play Console 14-day Closed Test (12+ testers) & Android 16 (API 36) `.aab` release**
