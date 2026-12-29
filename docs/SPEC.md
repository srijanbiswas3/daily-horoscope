# Daily Horoscope App — Technical & Product Specification

**Version:** 1.1 (Updated to match implemented architecture)  
**Date:** November 29, 2026  
**Target Platform:** React Native (Expo + TypeScript — Android, Web, and iOS-ready)

---

## 1. Executive Summary

A **Daily Horoscope** mobile & web application built in **React Native (Expo + TypeScript)** that delivers live horoscope readings personalized by a user's **Name** and **Date of Birth (DOB)**.

- **Zero Fake Data Policy:** All horoscope predictions are fetched live from real public APIs. If all configured APIs and the local cache are unavailable, the app displays an honest error/retry state rather than fabricated text.
- **Android & Web Working, iOS Ready:** Built using cross-platform React Native + Expo APIs so Android, Web (`react-native-web`), and iOS work from a single codebase.
- **Pluggable API Architecture:** Uses keyless public REST APIs with automatic fallback and daily local caching, while keeping a clean provider interface to swap in a commercial SLA-backed API later.

---

## 2. Public Horoscope APIs Used & How They Work

### 2.1 Active Provider Chain (Implemented in `src/api/horoscopeService.ts`)

Requests are routed through `getHoroscopeReading()` in the following order:

1. **Daily Local Cache (`AsyncStorage`):**
   - Key format: `horoscope_cache_v1:{sign}:{period}:{day}:{YYYY-MM-DD}`
   - Returns immediately on cache hit (unless user triggers pull-to-refresh or **Try Again**).
2. **Primary Provider — FreeHoroscopeAPI** (`src/api/providers/freeHoroscopeApi.ts`):
   - **Endpoint:** `GET https://freehoroscopeapi.com/api/v1/get-horoscope/{period}?sign={sign}`
   - **Periods Supported:** `daily`, `weekly`, `monthly`
   - **Auth:** None (keyless)
   - **Browser/Web Compatibility:** Returns `Access-Control-Allow-Origin: *` (CORS-enabled) via Cloudflare CDN, so it works directly in both mobile apps and web browsers.
   - **Timeout:** 8 seconds (`AbortController` with explicit timeout error).
   - **Response Shape:**
     ```json
     {
       "data": {
         "date": "2026-11-29",
         "period": "daily",
         "sign": "Aries",
         "horoscope": "..."
       }
     }
     ```
3. **Fallback 1 — Horoscope App API** (`src/api/providers/horoscopeAppApi.ts`):
   - **Endpoint:** `GET https://horoscope-app-api.vercel.app/api/v1/get-horoscope/{period}?sign={Sign}` (with `&day={day}` for `daily`)
   - **Periods Supported:** `daily`, `weekly`, `monthly`
   - **Auth:** None (keyless)
   - **Timeout:** 10 seconds.
   - **Note:** Used automatically if FreeHoroscopeAPI fails or is unreachable.
4. **Fallback 2 — Ohmanda Horoscope API** (`src/api/providers/ohmandaApi.ts`):
   - **Endpoint:** `GET https://ohmanda.com/api/horoscope/{sign}`
   - **Periods Supported:** `daily` (`today` only)
   - **Auth:** None (keyless)
   - **Timeout:** 10 seconds.

> **Why `aztro.sameerkumar.website` was excluded:** It has experienced prolonged downtime/unreliability in 2025–2026.

---

### 2.2 Commercial & Freemium APIs (For Production / App Store Scale)

When publishing commercially on Google Play / Apple App Store with SLA guarantees and higher quotas, swap in a commercial provider implementing `HoroscopeProvider` (`src/api/types.ts`):

| Provider | Free Tier Plan | Commercial / Paid Plans | Notes |
| :--- | :--- | :--- | :--- |
| **FreeAstroAPI** (`freeastroapi.com`) | **80 requests/day** forever free (no credit card) | Starts around **\$8/month** (~50,000 requests) | Good low-cost entry for indie apps. |
| **Navamsha** (`navamsha.in`) | **10,000 calls/month** forever free (no credit card) | Starts around **\$12/month** (₹999/mo) for 100,000 calls | 190+ endpoints (Western, Vedic, Numerology). |
| **Prokerala Astrology API** (`prokerala.com`) | **5,000 credits/month** forever free (5 req/min rate limit) | *Ruby* plan starts around **\$19/month** for 100,000 credits | Well-documented, credit-weighted endpoints. |
| **AstroLogics API** (`astrologics.in`) | **3,000 credits/30 days** (no credit card; ~1 credit/sign call) | Starter regional paid plans with overage support | Supports daily/weekly/monthly & multilingual. |
| **Astrology-API.io** | Limited sandbox (~50 requests/month) | Starts around **\$11/month** for 1,000 requests | Scales to publisher tiers. |
| **API Ninjas** (`api-ninjas.com`) | Free tier with `X-Api-Key` header | Paid plan required | **Commercial use is prohibited on the free tier.** |

> **Security Note for Commercial Keys:** When upgrading to a paid API key in production, proxy requests through a lightweight backend/edge function rather than embedding secret keys in the client bundle.

---

## 3. Personalization Logic (Name + Date of Birth)

### 3.1 From Date of Birth (DOB)
1. **Western Zodiac Sun Sign (`src/utils/zodiac.ts`):**
   - Calculated deterministically from month and day (`Aries` through `Pisces`), including the Dec 22 – Jan 19 Capricorn year boundary.
2. **Life Path Number (`src/utils/numerology.ts`):**
   - Pythagorean reduction of `YYYY`, `MM`, `DD` (preserving Master Numbers `11`, `22`, `33`).
3. **Age & Next Birthday Countdown (`src/utils/date.ts`):**
   - Calculates current age and days remaining until the next birthday.

### 3.2 From Name
1. **Personalized UI & Greetings:**
   - Time-of-day greeting (`Good Morning / Good Afternoon / Good Evening, {FirstName}`) and saved profile identity.
2. **Expression / Destiny Number (`src/utils/numerology.ts`):**
   - Pythagorean letter-to-number reduction (`A=1..I=9`, `J=1..R=9`, `S=1..Z=8`), displayed alongside the live API horoscope in the Cosmic Profile card.

---

## 4. Technical Architecture & File Structure

### 4.1 Tech Stack
- **Framework:** React Native + **Expo (SDK 58 / TypeScript)**
- **Web Support:** `react-dom` + `react-native-web`
- **Storage:** `@react-native-async-storage/async-storage` (profile persistence + daily horoscope cache)
- **Date Picker:** `@react-native-community/datetimepicker` (native Android/iOS) + `<input type="date">` on Web
- **Icons & Safe Area:** `@expo/vector-icons` (`Ionicons`), `react-native-safe-area-context`

### 4.2 Implemented Directory Structure
```text
App.tsx                              # SafeAreaProvider, onboarding gate, 3-tab shell
app.json                             # Android package, iOS bundleIdentifier, dark UI config
src/
├── api/
│   ├── types.ts                     # HoroscopeProvider & HoroscopeReading interfaces
│   ├── horoscopeService.ts          # Cache -> Primary -> Fallback orchestration
│   └── providers/
│       ├── freeHoroscopeApi.ts      # Primary: freehoroscopeapi.com (daily/weekly/monthly)
│       ├── horoscopeAppApi.ts       # Fallback 1: horoscope-app-api.vercel.app
│       └── ohmandaApi.ts            # Fallback 2: ohmanda.com (today daily)
├── components/
│   ├── CosmicSnapshot.tsx           # Zodiac traits + Life Path & Name Destiny numbers
│   ├── DobField.tsx                 # Cross-platform DOB picker (Android/iOS/Web)
│   ├── HoroscopeCard.tsx            # Live/cached reading card, loading & error/retry UI
│   └── SignBadge.tsx                # Zodiac symbol + name pill
├── screens/
│   ├── OnboardingScreen.tsx         # Name + DOB entry with live Zodiac & Life Path preview
│   ├── TodayScreen.tsx              # Personalized greeting, Today/Weekly/Monthly tabs
│   ├── ExploreScreen.tsx            # 12-sign grid with live modal reading
│   └── ProfileScreen.tsx            # Edit Name/DOB, API info, Clear Cached Readings
├── storage/
│   └── profileStorage.ts            # AsyncStorage profile & cache management
├── theme/
│   └── colors.ts                    # Dark celestial color tokens
└── utils/
    ├── date.ts                      # Local YYYY-MM-DD formatting & birthday stats
    ├── numerology.ts                # Life Path & Destiny number calculations
    └── zodiac.ts                    # DOB -> Sun Sign lookup & sign metadata
```

---

## 5. Running the App

- **Web (no device needed):** `npm run web` (serves at `http://localhost:8081`)
- **Android:** `npm run android` (or `npm start` and scan QR code with Expo Go)
- **iOS (requires macOS / Expo Go):** `npm run ios`
- **TypeScript Check:** `npm run typecheck`

---

## 6. V2 Roadmap: Product Review Fixes & Gen-Z AI Engine

Based on [horoscope-app-product-review-and-roadmap.md](./horoscope-app-product-review-and-roadmap.md) and tracked in [TASKS.md](./TASKS.md):

### 6.1 P0 UX, Trust & Accessibility Upgrades
- **Trust & Attribution:** Remove internal API names and raw exceptions from user-facing cards; show human freshness labels (`"Updated today"` / `"Last saved reading"`) and place `"Powered by FreeHoroscopeAPI"` in **About**.
- **Web & Mobile Polish:** Center web content (`maxWidth: 520px`), fix Explore modal scroll/back behavior, start onboarding with an empty DOB field, improve muted text contrast to `>= 4.5:1` (WCAG AA), and add semantic `accessibilityRole`/`accessibilityLabel` attributes.

### 6.2 AI Interpreter, Q&A & Monetization Architecture
- **Serverless Proxy (`/api/ai-horoscope.ts`):** Keeps LLM API keys off the client and verifies Supabase JWT + `subscriptions` / `tokens_balance` when `SUPABASE_SERVICE_ROLE_KEY` is configured.
- **Grounded Prompting:** Takes live horoscope data + Tropical/Sidereal planetary positions + Sun/Moon/Rising + Life Path & Name Destiny and outputs a witty summary, cosmic pun, **"The Receipts"** (real evidence), and life-area guidance—without generational labels.
- **Cosmic Tokens & Store (`PaywallModal.tsx`):**
  - Every user starts with **15 Cosmic Tokens** (**5 tokens per Ask the Stars question**), usable on any plan.
  - **Free vs. Plus Gating:** Basic daily/weekly/monthly readings, Moon Phase, 12-house SVG Chandra Kundli, and 12-sign Explore are Free; Natal Placements & Active Transits, Doshas & Future Shift timelines, and Sign Compatibility are Plus-gated at both the UI and API layers.
  - **Combo Bundles & Token Vault:** Plus + Token combo bundles, standalone token packs, and a `"Have a coupon?"` checkout step.
- **Visual System (`CosmicBackdrop.tsx`, `ZodiacConstellation.tsx`, `CosmicIcons.tsx`):** Multi-stop starry night gradient with shooting stars, floating zodiac glyphs, 12 animated SVG constellations, SVG planet/element icons, and `EnragingSunFlare` on active Doshas.
- **AI Cost:** **$0** to start on **Groq Free Tier** or **Google Gemini AI Studio Free Tier**; paid Gemini Flash-Lite scales at ~\$0.25–\$0.30 per 1M input tokens.

### 6.3 V3 Upgrades: Nebula Themes, Charts, Token Economy & Server Security
- **Onboarding & UX Flow:** 3-slide `WelcomeScreen` (`Continue to Sign In` / `Explore First`), `"Sign In to Checkout"` guard in `PaywallModal`, `"Save & View Horoscope"` direct jump in `ProfileScreen`, and accuracy notes on `TodayScreen` & `VedicKundliCard` when birth time or city is missing.
- **Visuals, Themes & Typography:** `ThemeContext` with 4 nebula palettes (**Cosmic Nebula** free; **Aurora Borealis**, **Solar Supernova**, and **Starlight Gold** via Plus or 25 Cosmic Tokens), floating vector constellations (`ZODIAC_CONSTELLATIONS`), custom `ZodiacGlyph` SVGs, `Cinzel` + `Plus Jakarta Sans` typography (`expo-font`), **Cosmic Astrolabe** app/splash/favicon/Android adaptive icons, and dark `#09071A` Android system navigation bar & splash screen.
- **Pickers & Resilient Networking:** Custom dark-themed Web calendar (`DobField`) and Hour/Minute/AM-PM wheel (`BirthTimeField`), native OS pickers on Android/iOS, `fetchWithTimeout` (avoiding `AbortSignal` Android quirks), 3-tier debounced city search (`Open-Meteo` → `Nominatim` → built-in major cities), and offline last-known reading fallback.
- **Charts, Compatibility & Token Economy:**
  - **Vedic | Western** chart switch (`NorthIndianKundliSvg` vs `WesternNatalWheelSvg`) + **Symbols | Codes** pictorial planet toggle + 5 life areas (*Love & Connections, Career & Focus, Health & Social Battery, Wealth & Opportunities, Obstacles & Plot Twists*) + real-data FOMO Dosha teaser.
  - **Ask the Stars:** Dynamic per-sign question pools rotating on each launch (`5` tokens/question).
  - **Token Sinks:** 1-time **Dosha Reveal** (`5` tokens), **24-Hour Sign Compatibility Match** (`5` tokens per chosen pair, plus Plus-only `M/F/NB` Gender Polarity), and permanent **Nebula Theme Unlock** (`25` tokens).
- **Server-First Security:** `api/_security.ts` (per-IP rate limiting, CORS allowlist, JWT & return-URL validation), `api/stripe-webhook.ts` (HMAC-SHA256 verification), `supabase/schema.sql` (`token_unlocks`, `spend_cosmic_tokens`, `record_daily_checkin`, `grant_cosmic_tokens` RPCs + `trg_protect_sensitive_profile_columns` anti-tampering trigger), and HTTP security headers in `vercel.json`.
