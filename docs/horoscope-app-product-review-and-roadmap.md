# Daily Horoscope App
## Product Critique, Strategy & Google Play Launch Roadmap

**Version:** 1.0  
**Date:** 5 December 2026  
**Prepared for:** Founding team  
**Live build reviewed:** https://daily-horoscope-sigma.vercel.app/  
**Document status:** Working draft — decisions required on market, astrology system and positioning

---

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [How this review was conducted](#2-how-this-review-was-conducted)
3. [Scorecard](#3-scorecard)
4. [What is already working](#4-what-is-already-working)
5. [Critical findings](#5-critical-findings)
6. [The core problem: the promise is bigger than the product](#6-the-core-problem-the-promise-is-bigger-than-the-product)
7. [Positioning and strategy](#7-positioning-and-strategy)
8. [The personalization engine](#8-the-personalization-engine)
9. [Product roadmap](#9-product-roadmap)
10. [Screen-by-screen UX specification](#10-screen-by-screen-ux-specification)
11. [Design system and accessibility](#11-design-system-and-accessibility)
12. [Subscription and monetization](#12-subscription-and-monetization)
13. [Technical architecture](#13-technical-architecture)
14. [Google Play launch checklist](#14-google-play-launch-checklist)
15. [ASO and store listing](#15-aso-and-store-listing)
16. [Launch and growth plan](#16-launch-and-growth-plan)
17. [Legal, privacy and trust](#17-legal-privacy-and-trust)
18. [Metrics and experimentation](#18-metrics-and-experimentation)
19. [90-day execution plan](#19-90-day-execution-plan)
20. [Risks and mitigations](#20-risks-and-mitigations)
21. [Open decisions](#21-open-decisions)
22. [References](#22-references)
23. [Appendices](#23-appendices)

---

## 1. Executive summary

### The verdict

The live build is a **clean prototype, not yet a personalized horoscope product**.

The visual design is a good base. The onboarding is frictionless. But the current app is a well-dressed **sun-sign viewer**: it calls a free horoscope API, receives one generic paragraph per zodiac sign, and shows that same paragraph to every user born under that sign. The user's name and date of birth only change the sun sign and a numerology calculation. That is not personalization, and it is not a defensible product.

The good news is that the same API already exposes **birth charts, planetary positions, Panchang, Vimshottari Dasha, compatibility scoring and tarot**. Real personalization can be built without changing vendors. The team is closer to a strong product than the current build suggests.

### The one-sentence positioning to build toward

> **"Your chart, not your sign."**  
> A 60-second daily briefing based on your actual birth chart and today's transits — with a clear explanation of *why* the reading applies to you.

### What must change before adding features

1. **Fix the promise.** Do not call it personalized until it uses the birth chart and transits.
2. **Fix the data foundation.** Add birth time and birth place, accounts, a backend and cloud sync.
3. **Fix trust.** Remove API internals from the UI, stop calling cached content "Live", rewrite error messages.
4. **Fix the experience.** Repair the broken Explore detail view, add loading and offline states, and make the app accessible.
5. **Then monetize.** Add a paywall, subscriptions, entitlements and restore purchases.

### Recommended next 30 days

| Week | Focus | Output |
|---|---|---|
| 0–1 | Decide market, astrology system and positioning; secure name and Play Console account; start recruiting 12 testers | Positioning statement, account setup, privacy policy |
| 2–3 | PRD, design system, backend foundation, birth place/timezone handling | Clickable prototype, data model, API proxy |
| 4–6 | Natal chart, transit engine, personalized readings, accounts, paywall, analytics | Testable MVP |
| 7–8 | Closed test with 12+ testers for 14 continuous days; fix activation and crashes | Production-access application |
| 9–12 | Soft launch, ASO, paywall experiments, retention loops | Staged rollout and first conversion data |

A realistic timeline for a solo founder is **4–6 months**, not 90 days. The 14-day closed-test requirement alone takes two weeks, and billing, content and design usually take longer than expected.

---

## 2. How this review was conducted

The live build was used end-to-end, not merely inspected visually:

- Completed onboarding with a test name and date of birth.
- Switched between Today, Weekly and Monthly readings.
- Opened Explore and tapped an individual zodiac sign.
- Changed the birth date in Profile and saved the change.
- Cleared cached readings and simulated an API failure.
- Reloaded the app to test persistence.
- Tested onboarding validation with an empty name.
- Inspected the client network requests and the JavaScript bundle.
- Ran a Lighthouse audit for accessibility, SEO and best practices.
- Inspected the DOM, computed styles, accessibility tree and storage keys.

### Evidence summary

| Observation | Detail |
|---|---|
| Data source | Direct browser calls to `freehoroscopeapi.com/api/v1/get-horoscope/{daily,weekly,monthly}?sign=…` |
| Storage | `localStorage`: `daily_horoscope_user_profile_v1` and `horoscope_cache_v1:<sign>:<period>:<date>` |
| Personalization inputs | Name and date of birth only |
| Reading uniqueness | One paragraph per sign and period; identical for all users of that sign |
| Accounts | None |
| Analytics / crash reporting | None detected in the bundle |
| Push notifications | None |
| Subscription / paywall | None |
| Routing | URL remains `/` on every screen; no deep links |
| Accessibility tree | Effectively empty; 0 `<button>` elements; 0 `aria-label`s |
| Lighthouse | Accessibility 83, SEO 60, Best Practices 100 |
| Contrast | Muted text `#737CA3` at 3.82–4.22:1, below the 4.5:1 AA threshold |
| Web assets | `/robots.txt`, `/manifest.json`, `/sitemap.xml` all return the SPA HTML with HTTP 200 |
| Desktop layout | Card stretches to 945 px in a 1000 px viewport; no content max-width |

---

## 3. Scorecard

| Area | Score | Rationale |
|---|---:|---|
| First impression / visual | 7/10 | Coherent dark cosmic aesthetic and clear hierarchy |
| Onboarding | 8/10 | Two fields, instant sign detection, Life Path hook |
| Personalization | 2/10 | Same paragraph for everyone born under a sign |
| Content depth | 3/10 | Four generic sentences; no life areas, transits or timing |
| Retention mechanics | 1/10 | No push, streak, widget or daily ritual |
| Monetization | 0/10 | No paywall, products, entitlements or restore |
| Trust and transparency | 4/10 | API internals exposed, misleading "Live" label, raw errors |
| Accessibility | 3/10 | No semantic buttons or labels; contrast failures |
| Technical foundation | 4/10 | No backend, accounts, analytics or crash reporting |
| Play Store readiness | 1/10 | No native build, privacy, billing or testing track |

**Overall assessment:** a promising prototype; the product, data foundation and business model are still missing.

---

## 4. What is already working

- **Frictionless onboarding.** Name and date of birth are enough to produce an immediate result. The "Detected Sign" and Life Path preview create a quick first-value moment.
- **Coherent visual direction.** Dark navy, warm gold and card-based layout. The app does not look broken or generic in its styling.
- **Sensible information architecture for a v0.** Today / Weekly / Monthly, plus Explore and Profile, is easy to understand.
- **Good engineering instincts.** The build includes caching, fallback providers, input validation and an error state with a retry action.
- **Expo / React Native.** One codebase can target Android and iOS, which is the right long-term choice.
- **Commercially usable API.** FreeHoroscopeAPI permits commercial and non-commercial use with attribution. Add a visible "Powered by FreeHoroscopeAPI" link in About or Credits.
- **Lightweight and fast.** The web bundle is approximately 960 KB, and the app loads quickly.

---

## 5. Critical findings

The following findings are ordered by business impact. Each includes the observed evidence and the recommended fix.

| # | Finding | Evidence | Fix | Priority |
|---|---|---|---|---|
| 1 | **The app is not personalized** | The client calls a sign-based API. The cache key is `horoscope_cache_v1:gemini:daily:today:2026-12-05`. Two Geminis with different birthdays receive identical text. | Build a natal-chart and transit engine; personalize by chart, not just sun sign. | P0 |
| 2 | **The UI exposes internal implementation** | "Live · FreeHoroscopeAPI", "Primary API: FreeHoroscopeAPI (Keyless, CORS-enabled)", "Clear Cached Readings", raw error "FreeHoroscopeAPI: simulated offline". | Remove provider names from user-facing screens. Put attribution in About. Rewrite errors in human language. | P0 |
| 3 | **"Live" is misleading** | The provider's own documentation states that horoscope dates are reading labels and do not prove freshness. Cached content is still labelled "Live". | Say "Updated today, 6:00 AM" or "Showing your last reading". Never imply freshness you cannot guarantee. | P0 |
| 4 | **Content is commodity and thin** | One four-sentence paragraph. No love, career, wellness or money sections; no lucky items, moon phase, transits or compatibility. | Structured, specific, actionable content with a "why this" explanation. | P0 |
| 5 | **There is no reason to return** | No notifications, streaks, widget, email or daily ritual. The product is pull-only. | Add a daily push at a personalized time, a widget, streaks and event-based alerts. | P1 |
| 6 | **No account and no data ownership** | Profile is stored in `localStorage`. Reinstalling loses everything. No cross-device sync and no purchase restore. | Anonymous-first authentication, cloud profile, account deletion, restore purchases. | P0 |
| 7 | **Birth data is incomplete** | Only date, no time or place. No rising sign, moon sign or houses. Cusp births can be misclassified. | Add birth time (optional but encouraged) and birth place, with timezone and coordinates. | P0 |
| 8 | **Explore is broken on web** | Tapping Aries renders the reading at `y ≈ 1119` in a 700 px viewport; the scroll container tops out around `scrollTop 258`, so the reading is clipped and unreachable. | Open a dedicated screen or modal with a clear back action; scroll to the top on open. | P0 |
| 9 | **Accessibility is not shippable** | Lighthouse accessibility 83; 0 `<button>` elements; 0 `aria-label`s; empty accessibility tree; no main landmark; contrast 3.82–4.22:1. | Semantic roles and labels, focus order, 44 pt targets, 4.5:1 contrast, TalkBack testing. | P1 |
| 10 | **No routing, deep links or SEO** | URL stays `/` for every screen; browser back does not navigate; SEO 60; no meta description; `robots.txt`, `manifest.json` and `sitemap.xml` return HTML. | Use Expo Router routes, add meta tags, robots, sitemap, manifest and a content max-width. | P1 |
| 11 | **No monetization infrastructure** | No paywall, products, entitlements, restore flow, backend webhook or subscription management. | Google Play Billing + RevenueCat + backend entitlement verification. | P0 |
| 12 | **No measurement** | No analytics, crash reporting or API health monitoring in the bundle. | PostHog or Amplitude, Sentry, API health alerts and a minimal event funnel. | P0 |

### Additional UX and quality issues

- The date input is **pre-filled with 1998-06-15**, and "Detected Sign Gemini" / "Life Path 3" appear before the user enters anything. Start with an empty field and do not show a result the user did not provide.
- The Weekly view shows the raw provider label `2026-11-30`. Use a human label such as "Week of Nov 30 – Dec 6".
- On desktop, the main card stretches to **945 px** in a 1000 px viewport. Add a content max-width of 480–560 px and center it.
- The native `<input type="date">` looks different on web and Android. Build a custom date picker for consistency.
- The loading state displays the raw text "Refreshing..." with no skeleton or spinner.
- The error state leaks the provider name and the internal exception message.
- The greeting takes the first name only ("Good Morning, Test"). This is acceptable, but confirm it is intentional.
- The "Cosmic Profile" currently contains only the sun sign, element, ruling planet, quality and numerology. It is not a cosmic profile. Add the full chart.

---

## 6. The core problem: the promise is bigger than the product

The current engine can be summarised as:

```
Date of birth → sun sign → one generic API paragraph
Name          → numerology "Name Destiny"
```

This produces three business problems:

1. **No differentiation.** Free horoscope websites, newspapers and social accounts publish the same kind of content.
2. **No retention.** After a few days, the user notices the text could apply to anyone. There is no reason to open the app again.
3. **No willingness to pay.** Users do not pay for generic text they can find for free.

The product must answer a question the current build cannot:

> "Why is this reading specifically about me, today?"

The answer is the birth chart plus today's transits. That is the foundation of every premium astrology product that retains users.

---

## 7. Positioning and strategy

### Recommended positioning

> **For people who check their horoscope but feel it is generic, [App] is a daily astrology app that reads your actual birth chart and today's transits, then gives you a 60-second, specific briefing you can act on — not a paragraph that could apply to anyone.**

### The three decisions that matter most

1. **Market:** India-first or US/global?
   - India-first: larger volume, lower ARPU, Hindi and regional languages, Vedic astrology, consultation culture, UPI.
   - US/global: smaller volume, higher ARPU, English, Western astrology, subscription willingness.
2. **Astrology system:** Western or Vedic?
   - Western: sun, moon, rising, houses, transits. Better for global subscription products.
   - Vedic: kundli, dasha, panchang, matchmaking. Better for India and the diaspora.
   - Do not mix the two in one reading at launch. Pick one and do it well.
3. **The wedge:** what will you be known for?
   - Real chart + transits + "why this" (recommended).
   - Compatibility and relationships.
   - AI astrologer chat.
   - Career and decision timing.
   - Vedic kundli in Hindi.

### Recommended launch choice

For a small team seeking a global subscription app:

- **System:** Western astrology, with a Vedic mode added later.
- **Market:** English-speaking launch in Canada, Australia or the Philippines; then the US and UK.
- **Wedge:** "Your chart, not your sign" — personalized daily briefing with explanations.
- **Price:** annual-first subscription, localized pricing.
- **Acquisition:** organic, ASO, creator partnerships and share cards before paid ads.

For an India-first product, the recommendation changes: lead with Vedic kundli, dasha and panchang, localize into Hindi and regional languages, price in INR, and consider a consultation marketplace in addition to subscriptions.

### Name and brand

"Daily Horoscope" is too generic to rank in the Play Store and too generic to trademark. Use a brand name plus a keyword.

Examples to evaluate (check trademarks, domains and handles before committing):

- Starlit: Daily Horoscope
- Lumina: Birth Chart & Horoscope
- Orbit: Personalized Astrology
- Sidera: Daily Horoscope
- Aster: Your Daily Chart

Play Store title limit is 30 characters. Do not use emojis, all caps or misleading terms.

---

## 8. The personalization engine

This is the most important section of the document. It is the difference between a prototype and a product.

### 8.1 Inputs

Collect:

- Full name
- Date of birth
- Time of birth (optional but strongly encouraged)
- Place of birth (search, with timezone and coordinates)
- Current location/timezone (for daily timing and notifications)

Geocode the birth place to latitude, longitude and the IANA timezone that applied at birth. Historical daylight-saving rules matter.

If the birth time is unknown:

- Offer a solar or noon chart.
- Clearly disclose that the rising sign and house placements are approximate.
- Do not display a fake rising sign.

### 8.2 Natal chart

Use FreeHoroscopeAPI's `POST /charts` with:

- Chart: D1 (Rasi) for Western/Vedic base chart
- Local birth date and time
- Latitude and longitude
- UTC offset at birth
- Ayanamsha: Lahiri for Vedic, tropical for Western
- Output: positions, or SVG

Store:

- Sun, Moon and Ascendant
- Planets in signs and houses
- Aspects and orbs
- Nakshatra and pada (Vedic)
- Divisional charts if needed (D9, D10)

Render your own SVG from the positions. Do not store the provider's chart image URL; it expires after 24 hours.

### 8.3 Today's sky

- `GET /api/v1/planetary-positions` for today's positions.
- `GET /api/v1/times` for sunrise, sunset, moon phase and moon illumination.
- `GET /api/v1/panchang` for the Vedic calendar.
- `POST /dasha` for Vimshottari periods (Vedic mode).
- `POST /shadbala` for planetary strength (advanced Vedic content).

### 8.4 Transit scoring

Compute which transits hit the user's natal points:

| Factor | Example | Weight |
|---|---|---|
| Planet speed | Moon changes sign every ~2.5 days; Saturn is slow and generational | Fast planets for daily content; slow planets for long-term themes |
| Aspect | Conjunction, opposition, trine, square, sextile | Trines and sextiles are supportive; squares and oppositions are tension |
| Orb | Exact vs applying vs separating | Exact aspects are strongest |
| House | Which life area is activated | Career, relationships, home, health, money |
| Natal point | Sun, Moon, Ascendant, Venus, Mars, etc. | Personal planets are more relevant than outer planets |
| Repetition | Same transit across multiple days | Build a narrative over the week |

### 8.5 Interpretation library

Build an astrologer-written library of fragments keyed by:

```
planet × sign × house × aspect × life area × tone
```

Each fragment should include:

- A one-line meaning
- A practical action
- A "why" explanation
- A caution or nuance

The LLM should only **phrase** the selected fragments. It should not invent astrology or add claims that are not in the library.

### 8.6 Output structure

Every daily reading should contain:

1. **Headline** — one sentence that sets the tone.
2. **Overall** — two to three sentences.
3. **Love** — one to two sentences.
4. **Career** — one to two sentences.
5. **Wellness** — one to two sentences, non-medical.
6. **Money** — one to two sentences, non-financial advice.
7. **Lucky items** — color, number, time window (optional, clearly framed as traditional).
8. **Cosmic weather** — moon phase, key transit, retrograde.
9. **Why this** — the actual transit or chart factor behind the reading.
10. **Action** — one small, concrete suggestion.

### 8.7 Example reading

> **Headline:** A softer day for connection — say the thing you have been avoiding.
>
> **Why this:** The Moon is in Cancer, trine your natal Sun in Pisces. That combination favours warmth, memory and honest conversation.
>
> **Love:** A conversation that felt risky yesterday will feel easier today. Lead with curiosity, not a conclusion.
>
> **Career:** Good for collaboration and review; less good for signing final contracts until Mercury clears its shadow.
>
> **Wellness:** Your energy is steady but inward. Protect a quiet hour.
>
> **Money:** Avoid impulse purchases after 6 pm; the mood is generous, not precise.
>
> **Lucky:** Color: sea glass. Number: 7. Window: 10:00–11:30 AM.
>
> **Action:** Send the message you drafted but did not send.

### 8.8 Feedback loop

After each reading, ask:

> "Did this feel accurate today?"

Options: Yes / Somewhat / No.

Store the response with the reading's transit data. Over time:

- Learn which topics and transits resonate with each user.
- Adjust the weighting of fragments.
- Improve the "why this" explanations.
- Identify content that consistently underperforms.

### 8.9 Content guardrails

- No medical, legal or financial advice.
- No fatalistic predictions.
- No fear-based upselling.
- No claims of guaranteed outcomes.
- Include a clear entertainment disclaimer.
- Provide crisis resources if a user expresses distress.
- Human-review a sample of generated content every week.

---

## 9. Product roadmap

### 9.1 MVP — required to launch

**Onboarding and account**

- Promise screen
- Name
- Date of birth
- Birth time (optional)
- Birth place search and timezone
- Calculating animation
- Chart reveal and first insight
- Notification permission after value
- Paywall after chart reveal
- Anonymous account, optional sign-in
- Account deletion

**Today**

- Greeting, date, Sun/Moon/Rising chips
- Headline
- Love / Career / Wellness / Money sections
- Cosmic weather
- Lucky items
- "Why this" expander
- Premium teaser
- Pull-to-refresh
- Last updated / offline indicator

**Chart**

- Natal wheel
- Planet list with sign and house
- Tap a planet for an explanation
- "How we calculate" link

**Explore**

- All zodiac signs
- Compatibility
- Moon calendar
- Articles

**You**

- Profile and birth data
- Subscription management and restore
- Notification settings
- Appearance
- Help and FAQ
- Privacy, Terms and Disclaimer
- About and API attribution

**Platform**

- Daily push notifications
- Share card
- Paywall and subscription
- Analytics and crash reporting
- Offline cache and error states
- Accessibility
- Privacy policy, terms and disclaimer
- Account deletion

### 9.2 V1.1 — retention

- Home-screen widget
- Streaks and daily check-in
- Journal and mood tracking
- Weekly forecast every Sunday
- Moon phase and Mercury retrograde alerts
- Compatibility invite loop
- Year-ahead report
- Localization: Hindi, Spanish, Portuguese, Indonesian
- Referral program

### 9.3 V2 — growth

- AI astrologer chat with credits or fair use
- Human astrologer consultations
- Voice readings
- Tarot
- Vedic kundli mode
- Community
- Wear OS
- Web app and SEO horoscope pages

### 9.4 Cut from launch

- Numerology as a headline feature
- Tarot, Vedic and Western systems at the same time
- Social feed
- Crystals or affiliate shop
- Wearables
- Too many tabs

**Pick one system and one promise for launch.** Add complexity only after retention is proven.

### 9.5 Feature priority matrix

| Feature | User value | Effort | Priority |
|---|---|---|---|
| Natal chart + rising sign | High | M | P0 |
| Personalized daily reading | High | L | P0 |
| Birth time and place | High | M | P0 |
| Accounts and cloud sync | High | M | P0 |
| Paywall and subscription | High | M | P0 |
| Analytics and crash reporting | High | S | P0 |
| Daily push notifications | High | M | P1 |
| Share card | High | S | P1 |
| Widget | High | M | P1 |
| Compatibility | High | M | P1 |
| Weekly/monthly forecasts | Medium | S | P1 |
| AI chat | High | L | P2 |
| Human consultations | High | L | P2 |
| Vedic mode | High (India) | L | P2 |
| Tarot | Medium | M | P2 |
| Community | Medium | L | P3 |

---

## 10. Screen-by-screen UX specification

### 10.1 Information architecture

Use four tabs:

1. **Today** — the daily ritual.
2. **Chart** — the differentiator: natal chart, planets, houses.
3. **Explore** — signs, compatibility, moon calendar, articles.
4. **You** — profile, subscription, settings.

### 10.2 Onboarding flow

| Step | Screen | Purpose | Notes |
|---|---|---|---|
| 1 | Promise | Set expectations | "Astrology that knows your chart, not just your sign." |
| 2 | Name | Personalize | Optional skip? Prefer required. |
| 3 | Date of birth | Sun sign and numerology | Empty by default. |
| 4 | Birth time | Rising sign and houses | Explain why it matters; allow "I don't know". |
| 5 | Birth place | Timezone and coordinates | Search with city suggestions. |
| 6 | Calculating | Build trust | Real progress, 2–4 seconds. |
| 7 | Chart reveal | The "aha" moment | Show Sun, Moon, Rising and one insight. |
| 8 | Notifications | Retention | Ask after value, not before. |
| 9 | Paywall | Monetization | Annual default, 3-day trial, clear terms. |

**Do not** ask for notifications or payment before the user sees their chart.

### 10.3 Today screen

```
┌─────────────────────────────────────┐
│ Good morning, Aarav        ⚙︎       │
│ Saturday, 5 December                │
│ ♊ Gemini  ☾ Cancer  ↑ Libra         │
├─────────────────────────────────────┤
│ Your day in 60 seconds              │
│ "A softer day for connection."      │
│                                     │
│ Love      ●●●○○                    │
│ Career    ●●●●○                    │
│ Wellness  ●●○○○                    │
│ Money     ●●●○○                    │
├─────────────────────────────────────┤
│ Cosmic weather                      │
│ Moon in Cancer · Waxing gibbous     │
│ Mercury retrograde in 4 days        │
├─────────────────────────────────────┤
│ Lucky: sea glass · 7 · 10:00–11:30  │
├─────────────────────────────────────┤
│ Why this reading?            ⌄      │
├─────────────────────────────────────┤
│ Unlock your full briefing →         │
└─────────────────────────────────────┘
```

Guidelines:

- Do not use unexplained scores. If you show scores, explain what they mean.
- Keep the first screen readable in one scroll on a small phone.
- Put the premium teaser after value, not before.
- Show "Updated today, 6:00 AM" or "Showing your last reading".

### 10.4 Chart screen

- Natal wheel with planets and houses.
- Planet list: sign, house, degree, retrograde flag.
- Tap a planet to see a plain-language explanation.
- "How we calculate" link.
- "Add birth time" prompt if the chart is approximate.

### 10.5 Explore screen

- Zodiac sign list with dates and elements.
- Tapping a sign opens a dedicated screen, not an inline detail below the grid.
- Back button and scroll-to-top on open.
- Compatibility entry point.
- Moon calendar.
- Articles and explainers.

### 10.6 You screen

- Profile and birth data.
- Subscription status, restore purchases, manage subscription.
- Notification settings: time, topics, quiet hours.
- Appearance: dark/light/system.
- Help and FAQ.
- Privacy, Terms, Disclaimer.
- About, credits and "Powered by FreeHoroscopeAPI".
- Delete account.

### 10.7 Paywall

See [Appendix A](#appendix-a-paywall-copy) for full copy.

### 10.8 Empty, loading and error states

| State | Design |
|---|---|
| Loading | Skeleton cards; no raw "Refreshing..." text |
| Offline | "You're offline. Showing your last reading from 6:00 AM." |
| API error | "We couldn't load your reading. Check your connection and try again." + Retry |
| No birth time | "Add your birth time to unlock your rising sign." |
| No chart | "We need your birth details to calculate your chart." |
| Subscription expired | "Your Plus access has ended. Renew to keep your daily briefing." |

### 10.9 Fix list for the current build

| Priority | Fix | Effort |
|---|---|---|
| P0 | Remove "FreeHoroscopeAPI" from all user-facing UI; add attribution in About | S |
| P0 | Replace "Live"/"Cached" with human freshness labels | S |
| P0 | Fix Explore detail: dedicated screen, back button, scroll to top | S |
| P0 | Add content max-width and center the web layout | S |
| P0 | Add semantic buttons, roles and accessibility labels | M |
| P0 | Add real routes and deep links | M |
| P0 | Add meta description, robots.txt, sitemap.xml and manifest.json | S |
| P0 | Start onboarding with an empty date field | S |
| P0 | Rewrite error messages without provider names or raw exceptions | S |
| P1 | Add skeleton loaders | S |
| P1 | Fix weekly date label | S |
| P1 | Move "Clear Cached Readings" to Help → Troubleshooting | S |
| P1 | Add birth time and place | M |
| P1 | Add accounts and cloud sync | M |
| P1 | Add analytics and crash reporting | S |

---

## 11. Design system and accessibility

### 11.1 Visual direction

- **Palette:** deep ink or navy, warm gold, cream text. Avoid the generic purple-gradient astrology cliché.
- **Typography:** a distinctive serif display (for example Fraunces or Cormorant) paired with a humanist sans (for example Inter or General Sans).
- **Motion:** slow constellation reveals, subtle parallax, haptics on key actions.
- **Dark first**, with light mode added later.
- **Imagery:** custom constellation or chart illustrations, not stock astrology clip art.

### 11.2 Design tokens

| Token | Recommendation |
|---|---|
| Background | `#0B1020` / `#111731` |
| Surface | `#161D3A` |
| Primary accent | `#F5C451` (warm gold) |
| Secondary accent | `#8FA7FF` (soft periwinkle) |
| Text primary | `#F7F8FC` |
| Text secondary | `#AEB6D6` (verify 4.5:1 contrast) |
| Border | `#273052` |
| Radius | 16–24 px |
| Spacing | 4/8 px scale |
| Touch target | Minimum 44×44 pt |

### 11.3 Accessibility requirements

- Semantic roles for every interactive element.
- `accessibilityLabel` / `aria-label` on icon-only buttons.
- Logical focus order and visible focus states.
- TalkBack testing on Android.
- Dynamic type and font scaling.
- 4.5:1 contrast for body text; 3:1 for large text.
- Reduce-motion support.
- Captions on all video.
- No color-only meaning.
- Screen-reader-friendly chart descriptions.

### 11.4 Performance

- Skeleton loaders for all asynchronous content.
- Cache today's reading and show it offline.
- p95 API response under 2 seconds.
- Precompute common transits.
- Optimize fonts and icon subsets.
- Measure startup time on low-end Android devices.

---

## 12. Subscription and monetization

### 12.1 Tier structure

| Tier | Price (US) | What you get | Purpose |
|---|---|---|---|
| **Free** | $0 | Onboarding, natal chart snapshot, today's headline plus one insight, 3-day forecast, sign explorer, basic compatibility | Acquisition, habit, reviews |
| **Plus** | $9.99/month or **$59.99/year** (3-day trial) | Full daily briefing (love, career, wellness, money), weekly/monthly/yearly, transit calendar, lucky windows, unlimited saved readings, notifications, widgets, 3 profiles, ad-free | Core subscription |
| **Pro** | $19.99/month or $119.99/year | Plus, plus AI astrologer chat (fair use), compatibility reports, year-ahead report, tarot, human-reviewed deep reports, priority support | Expansion and ARPU |
| **One-time** | $9.99–$49.99 | Year-ahead report, compatibility report, human reading | Non-subscribers and gifts |

**India pricing (if India-first):**

- Plus: ₹299/month or ₹1,499/year.
- Pro: ₹599/month or ₹2,999/year.
- Localize all price points; do not simply convert USD.

### 12.2 Why annual-first

RevenueCat's 2026 State of Subscription Apps report, based on 115,000+ apps and more than $16 billion in revenue, found:

- **Hard paywalls convert about 5× better than freemium** — 10.7% vs 2.1% download-to-paid by day 35 — with similar year-one retention.
- **Annual-dominant apps generate roughly 2× the revenue per install** of monthly-dominant apps.
- **55% of 3-day trial cancellations happen on day 0.** The first session decides the outcome.
- **31% of Google Play subscription cancellations are involuntary billing failures**, more than double the iOS rate. Grace periods, account hold and payment retries are essential.
- **Trials of 17+ days convert better** — 42.5% vs 25.5% — although most apps still use short trials.
- The median day-35 download-to-paid rate is **2.6% in North America** and **1.4% in India/Southeast Asia**.
- Median realized lifetime value per payer after year one is **$32 in North America** and **$14 in India/Southeast Asia**.

These are medians, not guarantees. Validate them with your own data.

### 12.3 Paywall strategy

Recommended launch approach: **value-first hard paywall**.

1. User completes onboarding.
2. User sees their actual chart — the "wow" moment.
3. The personalized daily briefing is blurred or teased.
4. Paywall: "Your chart is ready. Unlock your daily briefing."

This preserves the aha moment and captures high intent. Test freemium later if word-of-mouth is slow.

### 12.4 Trial and price experiments

- 3-day trial on annual vs 7-day trial.
- Annual $59.99 vs $49.99.
- Paywall immediately after chart vs after the second session.
- Monthly default vs annual default.
- Per-week price framing vs per-year framing.
- Localized price points by market.
- Introductory offer for the first year, if it does not train users to wait for discounts.

### 12.5 Billing and operations

- Use **Google Play Billing** for digital subscriptions.
- Do not link to external payment inside the app unless you are eligible for the US, EEA or India programmes.
- Use **RevenueCat** for entitlements, restore, webhooks, paywalls and subscription analytics.
- Verify entitlements on the backend via webhook; do not trust the client alone.
- Enable **grace period**, **account hold** and **payment retries**.
- Provide **Restore Purchases** and a **Manage Subscription** deep link.
- Disclose price, billing period, trial, renewal and cancellation clearly on the paywall.
- Budget **15–30%** for the Google Play fee. Subscriptions are often 15%; the first $1M per year is 15%.

### 12.6 Unit economics reality check

Illustrative calculation:

- Cost per install (CPI): $2.50
- Day-35 download-to-paid: 2.5%
- Annual price: $59.99
- Store fee: 15%

Revenue per install:

```
0.025 × $59.99 × 0.85 = $1.27
```

That is below the $2.50 CPI. You need organic acquisition, a higher price, or 5%+ conversion before scaling paid ads. Do not buy installs until LTV exceeds CAC.

### 12.7 Metrics to monitor

- Paywall view → trial start.
- Trial start → paid.
- Day-35 download-to-paid.
- Annual share of new subscribers.
- Refund rate.
- Involuntary churn.
- Renewal rate at month 1, month 2 and year 1.
- ARPU, ARPPU, LTV, CAC and payback period.

### 12.8 Monetization compliance

- Clear subscription terms and cancellation instructions.
- Free-trial disclosure before purchase.
- Restore purchases.
- Account deletion if accounts exist.
- No dark patterns, fake urgency or misleading claims.
- No fear-based selling.
- Follow Google Play's Payments, Subscriptions and Metadata policies.

---

## 13. Technical architecture

### 13.1 Current architecture

```
Expo app (web)
  └── direct calls → freehoroscopeapi.com
  └── localStorage → profile + cached readings
```

### 13.2 Target architecture

```
Expo app
  ├── Supabase or Firebase
  │     ├── Authentication
  │     ├── Postgres database
  │     ├── Storage
  │     └── Row-level security
  ├── Backend proxy (Supabase Edge Functions or Cloudflare Worker)
  │     ├── FreeHoroscopeAPI (cached, retried, rate-limited)
  │     ├── Natal chart and transit engine
  │     ├── Content pipeline (rules + LLM + human review)
  │     └── Subscription webhooks
  ├── RevenueCat
  │     └── Google Play Billing entitlement
  ├── Expo Notifications / FCM
  ├── PostHog (analytics, flags, experiments)
  ├── Sentry (crashes and performance)
  └── MMKV / SecureStore (local cache and tokens)
```

### 13.3 Recommended stack

| Need | Recommendation |
|---|---|
| App framework | Expo (latest SDK), TypeScript, Expo Router |
| Data fetching | TanStack Query |
| State | Zustand |
| Backend | Supabase (Postgres, Auth, Edge Functions) |
| Subscriptions | RevenueCat + Google Play Billing |
| Analytics | PostHog |
| Crash reporting | Sentry |
| Push notifications | Expo Notifications + FCM |
| Local storage | MMKV; SecureStore for tokens |
| Charts and visuals | React Native Skia + Reanimated |
| Build and release | EAS Build, EAS Submit, EAS Update |
| Testing | Jest, React Native Testing Library, Maestro |

### 13.4 Data model

| Table | Key fields |
|---|---|
| `users` | id, auth provider, created_at, country, deletion_requested_at |
| `profiles` | user_id, name, birth_date, birth_time, birth_place, lat, lng, timezone, time_known |
| `charts` | profile_id, system, placements JSON, houses JSON, computed_at |
| `readings` | profile_id, date, period, content JSON, transits JSON, generated_at |
| `subscriptions` | user_id, entitlement, product_id, expires_at, platform, status |
| `devices` | user_id, push_token, timezone, notification_time, opt_in |
| `events` | user_id, event_name, properties JSON, created_at |
| `feedback` | reading_id, accurate, note, created_at |

### 13.5 Content pipeline

1. Astrologer writes interpretation fragments.
2. Rule engine selects fragments based on chart and transits.
3. LLM composes 120–180 words using only those fragments.
4. Fact-check against chart data.
5. Human review a sample and maintain an evaluation set.
6. Apply guardrails: no medical, legal, financial, self-harm or fatalistic claims.
7. Cache per user and day; precompute common transits; monitor cost.
8. Collect "accurate / not accurate" feedback and tune weights.

### 13.6 Notifications

- Daily local notification at the user's chosen time, with timezone handling.
- Server push for high-engagement events: full moon, new moon, Mercury retrograde, eclipse, birthday.
- Deep link directly into the reading.
- Quiet hours and frequency caps.
- A/B test copy. Specific hooks outperform generic ones:
  - "Moon in Cancer: a softer day for Gemini" beats "Your horoscope is ready".

### 13.7 Analytics events

Minimum event set:

| Event | When | Key properties |
|---|---|---|
| `app_open` | App launch | source, version, country |
| `onboarding_start` | Onboarding begins | source |
| `onboarding_complete` | Onboarding finishes | duration, birth_time_provided |
| `birth_data_entered` | Birth data saved | time_known, place_selected |
| `chart_viewed` | Chart screen opens | system |
| `reading_viewed` | Reading viewed | period, sign, sections_expanded |
| `why_this_opened` | Explanation expanded | transit |
| `reading_feedback` | User rates accuracy | accurate |
| `paywall_viewed` | Paywall shown | trigger, variant |
| `trial_started` | Trial begins | product, price |
| `purchase_completed` | Purchase succeeds | product, price, country |
| `restore_completed` | Restore succeeds | product |
| `notification_permission` | Permission result | granted |
| `notification_opened` | Push opened | campaign, deep_link |
| `share_tapped` | Share action | format |
| `sign_explored` | Sign opened | sign |
| `api_error` | API failure | endpoint, status, latency |

### 13.8 Security

- Encrypt birth data at rest.
- Use row-level security in the database.
- Never ship secrets in the client.
- Rate-limit the backend proxy.
- Use HTTPS everywhere.
- Provide account deletion and data export.
- Follow least-privilege access.
- Log administrative access.

### 13.9 Quality

- Unit tests for sign boundaries, timezones, DST, 29 February and cusp dates.
- Contract tests against the horoscope API.
- End-to-end tests for onboarding → chart → paywall → purchase.
- Low-end Android testing, font scaling, TalkBack and offline mode.
- Crash-free sessions above 99.5%.
- p95 API latency below 2 seconds.

---

## 14. Google Play launch checklist

### 14.1 Account and testing

- [ ] Google Play Console account ($25).
- [ ] Identity verification.
- [ ] Payments profile, tax information and bank account.
- [ ] **If the personal account was created after 13 November 2023: run a closed test with at least 12 testers opted in continuously for 14 days before applying for production access.**
- [ ] Internal testing → closed testing → production access → staged rollout (5% → 20% → 50% → 100%).

### 14.2 Technical requirements

- [ ] **Target Android 16 (API 36).** As of December 2026, new apps and updates must target API 36. Existing apps must target API 35+ to remain available to new users.
- [ ] **16 KB page size support** for native libraries. Verify Expo and React Native dependencies.
- [ ] Current Google Play Billing Library.
- [ ] Subscriptions configured with base plans and offers.
- [ ] Edge-to-edge layout.
- [ ] Predictive back support.
- [ ] Android 13+ notification permission flow.
- [ ] `.aab` built with EAS Build.
- [ ] Play App Signing and version-code strategy.
- [ ] No unnecessary permissions. Prefer place search over GPS.
- [ ] Test on Android 16, low-end devices, tablets and foldables.

### 14.3 Policy and declarations

- [ ] Public privacy policy URL.
- [ ] Terms of service.
- [ ] Entertainment disclaimer.
- [ ] **Data safety form**: name, birth date/time/place, email, purchase history, app activity and diagnostics; encrypted in transit; deletion available; not sold.
- [ ] **Account deletion**: in-app path and public web URL, required if accounts exist.
- [ ] Content rating questionnaire (IARC).
- [ ] Target audience declaration.
- [ ] Ads declaration.
- [ ] AI-generated content policy compliance, if AI chat or AI-generated text is added.
- [ ] Payments policy compliance: Play Billing, clear terms, restore purchases.
- [ ] App access instructions or test account for reviewers.
- [ ] Pre-launch report reviewed; crashes, ANRs and accessibility issues fixed.

### 14.4 Store listing assets

- [ ] Title, 30 characters or fewer.
- [ ] Short description, 80 characters or fewer.
- [ ] Full description, 4,000 characters or fewer.
- [ ] Icon, 512×512.
- [ ] Feature graphic, 1024×500.
- [ ] Phone screenshots, minimum 2 and maximum 8.
- [ ] Tablet screenshots.
- [ ] Preview video, 15–30 seconds, with captions.
- [ ] Category, tags and contact email.
- [ ] Localized listings for priority markets.

### 14.5 Release

- [ ] Version code and version name.
- [ ] Release notes.
- [ ] Staged rollout.
- [ ] Crash and ANR monitoring.
- [ ] Review response plan.
- [ ] Refund and support process.

---

## 15. ASO and store listing

### 15.1 Naming

"Daily Horoscope" is too generic. Use a brand plus a keyword.

Examples (verify trademarks, domains and handles first):

- Starlit: Daily Horoscope
- Lumina: Birth Chart & Horoscope
- Orbit: Personalized Astrology
- Sidera: Daily Horoscope
- Aster: Your Daily Chart

### 15.2 Listing draft

**Title:** Starlit: Daily Horoscope

**Short description:**
"Your birth chart, today. Personalized horoscopes, compatibility and moon phases."

**Full description outline:**

1. **Hook:** "Not just your sun sign."
2. **What makes it different:** "Your daily reading is based on your birth chart and today's transits."
3. **What you get:** daily briefing, love, career, wellness, money, timing, compatibility, moon calendar.
4. **Why it feels personal:** "See exactly which transit is shaping your day."
5. **Trust:** "Private by design. Delete your data anytime."
6. **Call to action:** "Start your free trial."

Avoid keyword stuffing, fake testimonials, awards you do not have, and claims you cannot support.

### 15.3 Screenshot story

1. "Not just your sun sign" — chart wheel and Sun/Moon/Rising.
2. "Your day in 60 seconds" — personalized daily card.
3. "Love, career, wellness, money" — sectioned reading.
4. "Know your timing" — moon phase, retrogrades, lucky windows.
5. "Better with your person" — compatibility.
6. "A gentle nudge every morning" — notification or widget.

### 15.4 Preview video

- 15–30 seconds.
- Show onboarding → chart reveal → daily reading → notification.
- Use captions; do not rely on sound.
- Show the real product, not a mockup that differs from the app.

### 15.5 Ratings and reviews

- Use the in-app review API after a positive moment, such as the third reading or a saved insight.
- Never prompt immediately after launch or after a paywall.
- Respond to negative reviews with a specific fix or support path.
- Track rating by app version and country.

---

## 16. Launch and growth plan

### 16.1 Soft launch

Launch in one English-speaking market first, for example Canada, Australia or the Philippines.

Measure:

- Day 1, day 7 and day 30 retention.
- Paywall conversion and trial-to-paid.
- Refund rate and involuntary churn.
- Crash-free sessions.
- Store rating.

Only scale to the US and UK after retention and conversion are healthy.

### 16.2 Acquisition channels

**Organic first**

- ASO: brand plus keyword, localized listings, screenshot experiments.
- SEO: public horoscope pages for each sign, moon calendar, retrograde explainers.
- Share cards: beautiful, anonymous, no birth data.
- Creator partnerships: astrology TikTok and Instagram creators.
- Referral: compatibility invite loop.
- Community: Discord or WhatsApp beta group.
- Email capture on the web.

**Paid later**

- Meta and TikTok UGC ads.
- Apple Search Ads if you launch on iOS.
- Start small, measure CPI and day-7 ROAS.
- Do not scale paid until LTV exceeds CAC.

### 16.3 Seasonal hooks

- Mercury retrograde.
- Full moon and new moon.
- Eclipses.
- Zodiac season changes.
- Valentine's Day and relationship content.
- New Year and year-ahead reports.
- Birthday forecasts.

### 16.4 Retention loops

- Daily push at a personalized time.
- Home-screen widget.
- Streaks and daily check-in.
- Weekly forecast on Sunday.
- Journal and mood correlation.
- Compatibility invites.
- Birthday and year-ahead reports.

---

## 17. Legal, privacy and trust

### 17.1 Privacy

- Birth data is sensitive personal data. Minimize collection, encrypt at rest, restrict access and support deletion.
- Comply with GDPR, CCPA and India's DPDP Act where applicable.
- Explain what is collected, why, how long it is retained and who it is shared with.
- Provide data export and deletion.
- Do not sell personal data.

### 17.2 Terms and disclaimer

Include a clear entertainment disclaimer:

> "Astrology is provided for entertainment and self-reflection. It is not medical, legal, financial or psychological advice. Do not make important decisions solely on the basis of a reading."

### 17.3 Age and safety

- 18+ is the simplest policy.
- If allowing 13–17, follow families and teen policies and avoid manipulative monetization.
- Provide crisis resources if a user expresses distress.
- Moderate AI-generated content.

### 17.4 AI disclosure

If the app generates text or offers chat:

- Disclose that AI is used.
- Explain what is AI-generated and what is human-reviewed.
- Moderate outputs.
- Provide human escalation for harmful content.
- Follow Google Play's AI-generated content policy.

### 17.5 API attribution

FreeHoroscopeAPI requires a visible "Powered by FreeHoroscopeAPI" link. Place it in About or Credits, not in the main reading experience.

### 17.6 Trust principles

- Do not fake "live" data.
- Do not use fear-based selling.
- Do not imply guaranteed outcomes.
- Do not hide cancellation.
- Do not exploit vulnerable users.
- Show your sources and calculations.

---

## 18. Metrics and experimentation

### 18.1 North-star metric

**Weekly active readers** — users who complete at least three readings per week. This captures the habit, not just app opens.

### 18.2 Funnel

```
Install → Onboarding → Chart viewed → First reading → D1 → D7 → D30
        → Paywall viewed → Trial started → Paid → Renewal
```

### 18.3 Targets

| Metric | Realistic target |
|---|---|
| Onboarding completion | > 70% |
| Chart viewed (activation) | > 60% |
| Day 1 retention | 35–45% |
| Day 7 retention | 20–25% |
| Day 30 retention | 10–15% |
| Paywall view → trial | 5–15% |
| Trial → paid | 30–50% |
| Day-35 download-to-paid | 2–5% (hard-paywall top decile ~10%) |
| Annual share | > 50% |
| Refund rate | < 3% |
| Crash-free sessions | > 99.5% |
| Store rating | > 4.5 |
| Notification opt-in | > 50% |

### 18.4 Experiment backlog

| Experiment | Hypothesis |
|---|---|
| Birth time required vs optional | Requiring it improves personalization but reduces completion. |
| 3-day vs 7-day trial | Longer trial increases trial-to-paid without increasing refunds. |
| Annual default vs monthly default | Annual default increases revenue per install. |
| Paywall after chart vs after second session | Earlier paywall increases conversion but may reduce activation. |
| "Per week" price framing | Framing reduces price shock and increases annual take rate. |
| Specific push copy vs generic | Specific transit hooks increase open rate. |
| Free daily headline vs full free reading | Gating depth increases conversion without hurting reviews. |

---

## 19. 90-day execution plan

### Phase 0 — Decide and set up (week 0–1)

- Choose market: India-first or US/global.
- Choose system: Western or Vedic.
- Lock positioning: "Your chart, not your sign."
- Secure name, domain and social handles; check trademarks.
- Open Google Play Console and payments profile.
- Start recruiting 12 closed-testers.
- Write privacy policy, terms and disclaimer.

**Exit criteria:** one-page positioning, name secured, Play Console active, tester list started.

### Phase 1 — Foundation (week 2–3)

- Write PRD and screen-by-screen specification.
- Build design system and clickable prototype.
- Set up Supabase, authentication and database schema.
- Build backend proxy and caching for the horoscope API.
- Implement birth place search, geocoding and timezone handling.
- Add analytics and crash reporting.

**Exit criteria:** test user can onboard, save birth data and retrieve a cached reading through the backend.

### Phase 2 — Core product (week 4–6)

- Build natal chart calculation and chart screen.
- Build transit engine and interpretation library.
- Generate personalized daily, weekly and monthly readings.
- Add Today, Chart, Explore and You screens.
- Add accounts, cloud sync and account deletion.
- Add paywall, RevenueCat and Google Play Billing.
- Add notifications, share card and offline cache.
- Complete accessibility pass.

**Exit criteria:** internal build can complete the full flow, including a test purchase.

### Phase 3 — Closed test (week 7–8)

- Recruit and onboard 12+ testers.
- Keep them opted in continuously for 14 days.
- Collect feedback through a dedicated channel.
- Fix activation drop-off, crashes and paywall issues.
- Run a pre-launch report.

**Exit criteria:** 12+ testers for 14 continuous days, critical bugs fixed, production-access application submitted.

### Phase 4 — Soft launch (week 9–10)

- Apply for production access.
- Prepare store listing, screenshots and preview video.
- Stage rollout at 5%.
- Soft-launch in one market.
- Measure retention, conversion and refunds.

**Exit criteria:** stable release, early retention data, no policy issues.

### Phase 5 — Iterate (week 11–12)

- Run paywall, trial and pricing experiments.
- Improve notification copy and timing.
- Add widget or streak if retention needs it.
- Prepare the next market or localization.

**Exit criteria:** one validated acquisition channel and one validated paywall variant.

---

## 20. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Generic content | High churn, low willingness to pay | Build chart + transit personalization and "why this" |
| API dependency | Outages, rate limits, provider changes | Backend proxy, caching, fallback provider, own chart engine |
| Low retention | Poor store ranking and unit economics | Daily push, widget, streaks, weekly forecast, compatibility |
| High CAC | Negative unit economics | Organic/ASO/creator first; paid only after LTV > CAC |
| Involuntary churn | Revenue loss | Grace period, account hold, payment retries, billing-issue messaging |
| Policy rejection | Launch delay | Privacy policy, data safety, content rating, billing compliance |
| Accessibility complaints | Low ratings, legal risk | Semantic roles, labels, contrast, TalkBack testing |
| AI content risk | Harmful advice, policy action | Human-reviewed library, guardrails, moderation, disclaimers |
| Name/trademark conflict | Rebranding cost | Search before launch; secure domain and handles |
| Privacy breach | Reputation and legal damage | Encryption, least privilege, deletion, audit logs |
| Solo-founder bandwidth | Missed deadlines | Narrow MVP, cut features, use managed services |

---

## 21. Open decisions

The following decisions are required before the next design and build phase:

1. **Market:** India-first or US/global?
2. **Astrology system:** Western, Vedic, or both in separate modes?
3. **Wedge:** daily guidance, compatibility, AI chat, or career timing?
4. **Business model:** subscription only, subscription plus consultations, or freemium with ads?
5. **Team:** solo founder, or do you have design, content and marketing support?
6. **Budget:** how much for design, astrologer review, tools and user acquisition?
7. **Timeline:** is a 4–6 month launch acceptable, or is there a hard deadline?
8. **Brand:** are you willing to move away from "Daily Horoscope" to a differentiated name?

---

## 22. References

### Google Play

- Target API levels: https://developer.android.com/google/play/requirements/target-sdk
- App testing requirements for new personal developer accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play Payments policy: https://support.google.com/googleplay/android-developer/answer/10281818
- Metadata policy: https://support.google.com/googleplay/android-developer/answer/9898842
- 16 KB page size: https://developer.android.com/guide/practices/page-sizes
- Google Play Academy: https://playacademy.exceedlms.com/

### Subscription benchmarks

- RevenueCat, State of Subscription Apps 2026: https://www.revenuecat.com/state-of-subscription-apps/
- RevenueCat React Native docs: https://www.revenuecat.com/docs/getting-started/installation/reactnative

### API and astrology

- FreeHoroscopeAPI terms: https://freehoroscopeapi.com/terms
- FreeHoroscopeAPI documentation: https://freehoroscopeapi.com/docs
- FreeHoroscopeAPI Vedic chart guide: https://freehoroscopeapi.com/docs/charts
- Swiss Ephemeris: https://www.astro.com/swisseph/

### Technology

- Expo: https://docs.expo.dev/
- Supabase: https://supabase.com/docs
- PostHog: https://posthog.com/docs
- Sentry React Native: https://docs.sentry.io/platforms/react-native/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Material 3 accessibility: https://m3.material.io/foundations/accessible-design/overview

### Competitors to study (not copy)

- **Co-Star** — brand voice, minimal design, push notifications, social sharing.
- **The Pattern** — deep personality copy, compatibility, social loop.
- **Nebula** — subscription breadth and live advisors.
- **CHANI** — editorial quality and inclusive tone.
- **Sanctuary** — chat-first astrology.
- **TimePassages** — professional-grade charts.
- **AstroTalk / AstroSage** — India, consultations, regional languages.

---

## 23. Appendices

### Appendix A: Paywall copy

**Headline:** Your chart, not your sign.

**Subhead:** A daily briefing based on your birth chart and today's sky — love, career, energy and timing.

**Bullets:**

- Your real chart: Sun, Moon and Rising.
- What is happening for you today — and why.
- Know your timing: moon phases, retrogrades and lucky windows.
- New every morning at 7:00 AM.

**Plans:**

- **Annual:** $59.99/year — about $1.15/week — save 62% — **best value**.
- **Monthly:** $9.99/month.
- 3-day free trial on annual.

**CTA:** Start my free trial.

**Fine print:** 3 days free, then $59.99/year. Cancel anytime in Google Play. Terms · Privacy.

**Secondary actions:** Restore purchases · Manage subscription · Close.

**Rules:**

- No fake countdown.
- No fake scarcity.
- No fear-based copy.
- Show the real price and renewal terms.
- Make the close button obvious.

### Appendix B: Sample personalized reading

> **Headline:** A softer day for connection — say the thing you have been avoiding.
>
> **Why this:** The Moon is in Cancer, trine your natal Sun in Pisces. That combination favours warmth, memory and honest conversation.
>
> **Love:** A conversation that felt risky yesterday will feel easier today. Lead with curiosity, not a conclusion.
>
> **Career:** Good for collaboration and review; less good for signing final contracts until Mercury clears its shadow.
>
> **Wellness:** Your energy is steady but inward. Protect a quiet hour.
>
> **Money:** Avoid impulse purchases after 6 pm; the mood is generous, not precise.
>
> **Lucky:** Color: sea glass. Number: 7. Window: 10:00–11:30 AM.
>
> **Action:** Send the message you drafted but did not send.

### Appendix C: Analytics event taxonomy

| Event | Trigger | Properties |
|---|---|---|
| `app_open` | App launch | source, version, country |
| `onboarding_start` | Onboarding begins | source |
| `onboarding_complete` | Onboarding finishes | duration, birth_time_provided |
| `birth_data_entered` | Birth data saved | time_known, place_selected |
| `chart_viewed` | Chart screen opens | system |
| `reading_viewed` | Reading viewed | period, sign, sections_expanded |
| `why_this_opened` | Explanation expanded | transit |
| `reading_feedback` | Accuracy rating | accurate |
| `paywall_viewed` | Paywall shown | trigger, variant |
| `trial_started` | Trial begins | product, price |
| `purchase_completed` | Purchase succeeds | product, price, country |
| `restore_completed` | Restore succeeds | product |
| `notification_permission` | Permission result | granted |
| `notification_opened` | Push opened | campaign, deep_link |
| `share_tapped` | Share action | format |
| `sign_explored` | Sign opened | sign |
| `api_error` | API failure | endpoint, status, latency |

### Appendix D: Data safety form draft

| Data type | Collected | Purpose | Shared | Optional | Encrypted in transit | Deletable |
|---|---|---|---|---|---|---|
| Name | Yes | Account, personalization | No | No | Yes | Yes |
| Birth date | Yes | Chart calculation | No | No | Yes | Yes |
| Birth time | Yes | Chart calculation | No | Yes | Yes | Yes |
| Birth place | Yes | Timezone and chart | No | Yes | Yes | Yes |
| Email | If sign-in used | Account, support | No | Yes | Yes | Yes |
| Purchase history | Yes | Subscription management | RevenueCat, Google | No | Yes | Yes |
| App activity | Yes | Analytics, product improvement | Analytics provider | Yes | Yes | Yes |
| Diagnostics | Yes | Crash reporting | Sentry | Yes | Yes | Yes |
| Location | Only if user chooses | Timezone and local timing | No | Yes | Yes | Yes |

**Notes:**

- Do not sell personal data.
- Provide in-app account deletion and a public web deletion URL.
- Keep the privacy policy consistent with the data safety form.
- Review the form after adding any new SDK.

### Appendix E: Closed-test plan

**Goal:** satisfy Google Play's requirement and gather useful product feedback.

**Requirements:**

- At least 12 testers.
- Opted in continuously for 14 days.
- Represent the intended audience.
- Use all major features.

**Recruitment:**

- Friends, family and colleagues.
- Astrology communities and social followers.
- Early-access waitlist.
- Local meetups or online groups.

**Tester instructions:**

- Complete onboarding with real birth data.
- Read the daily briefing for at least 7 days.
- Try weekly and monthly readings.
- Try compatibility.
- Test notifications.
- Attempt a test purchase in the internal track.
- Report bugs and confusing moments.

**Feedback channels:**

- Dedicated WhatsApp or Discord group.
- In-app feedback form.
- Weekly 15-minute call with 3–5 testers.
- Google Play testing feedback.

**Exit criteria:**

- 12+ testers for 14 continuous days.
- No critical crashes.
- Activation above 60%.
- Paywall flow works end to end.
- Privacy policy and data safety complete.
- Production-access application submitted.

### Appendix F: Priority fix backlog

| ID | Fix | Priority | Effort | Owner |
|---|---|---|---|---|
| F-01 | Remove API provider names from UI | P0 | S | Engineering |
| F-02 | Replace "Live"/"Cached" with human freshness labels | P0 | S | Engineering |
| F-03 | Fix Explore detail screen and back navigation | P0 | S | Engineering |
| F-04 | Add content max-width and center web layout | P0 | S | Engineering |
| F-05 | Add semantic buttons, roles and labels | P0 | M | Engineering |
| F-06 | Add routes and deep links | P0 | M | Engineering |
| F-07 | Add meta description, robots, sitemap and manifest | P0 | S | Engineering |
| F-08 | Start onboarding with an empty date field | P0 | S | Engineering |
| F-09 | Rewrite error messages without raw exceptions | P0 | S | Engineering |
| F-10 | Add skeleton loaders | P1 | S | Design/Engineering |
| F-11 | Fix weekly date label | P1 | S | Engineering |
| F-12 | Move "Clear Cached Readings" to Help | P1 | S | Engineering |
| F-13 | Add birth time and place | P1 | M | Engineering |
| F-14 | Add accounts and cloud sync | P1 | M | Engineering |
| F-15 | Add analytics and crash reporting | P1 | S | Engineering |
| F-16 | Add daily push notifications | P1 | M | Engineering |
| F-17 | Add share card | P1 | S | Design/Engineering |
| F-18 | Add natal chart and transit engine | P0 | L | Engineering/Content |
| F-19 | Add paywall and subscriptions | P0 | M | Engineering |
| F-20 | Add privacy policy, terms and disclaimer | P0 | S | Legal/Founder |

---

## Document control

| Version | Date | Change |
|---|---|---|
| 1.0 | 5 December 2026 | Initial product critique, strategy and launch roadmap |

**Next step:** answer the open decisions in Section 21. The next deliverable should be a PRD, a screen-by-screen design specification and a prioritized engineering backlog.
