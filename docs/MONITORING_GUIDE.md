# AstroDrop — Simple Monitoring, Crash Analysis & Excel Export Guide

Everything runs on **₹0 cost** using Supabase Postgres (`analytics_events` + `app_crashes`), with optional free **PostHog** dashboards (`EXPO_PUBLIC_POSTHOG_KEY`, up to 1M events/month).

---

## 1. What Is Tracked Automatically

| Event / Table | What It Tells You |
| --- | --- |
| `screen_viewed` | Which page/tab users are on (`welcome`, `onboarding`, `auth`, `today`, `ask`, `vedic`, `explore`, `profile`) |
| `paywall_opened` | When users open the Store / Upgrade modal (`mode`, `currentPlan`, `tokensBalance`) |
| `checkout_clicked` | **Which exact plan/token pack** users click (`combo_annual`, `combo_monthly`, `combo_starter`, `pack_5`, `pack_10`, `pack_30`, `pack_100`), `stage` (`selected` → `signin_required` / `confirm_clicked`), `currency`, `amount_minor`, `coupon` |
| `feature_clicked` | Key actions like `chart_house_click`, `compat_check`, `theme_preview`, tutorial drop-off |
| `reading_viewed` / `sign_explored` / `share_tapped` / `ai_question_asked` / `token_spent` / `streak_checkin` / `coupon_applied` / `reading_feedback` | Core retention & engagement funnel |
| **`app_crashes` table** + `app_error` event | Uncaught React UI crashes (`AppErrorBoundary`), native JS crashes (`ErrorUtils`), and web errors/promise rejections — including **exact message, stack trace, screen, platform, and app version** (deduplicated & capped at 10/session) |

---

## 2. How to View It in Excel (2 Easy Ways)

### Way A — 1-Click in Supabase Dashboard (no terminal)
1. Open **Supabase Dashboard → Table Editor → `analytics_events`** (or **`app_crashes`**).
2. Click **Export → CSV** and open directly in **Microsoft Excel** or **Google Sheets**.

### Way B — Automated Excel-Ready CSVs (`scripts/export-monitoring-csv.mjs`)
```powershell
$env:SUPABASE_URL="https://qdilwjajdlftisozbdpg.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="eyJ..."   # or sb_secret_...
node scripts/export-monitoring-csv.mjs
```
Creates 3 UTF-8 Excel-friendly CSVs in `docs/local/` (git-ignored):
- `docs/local/analytics_summary.csv` — quick grouped counts
- `docs/local/analytics_events.csv` — full events with `screen`, `product`, `stage`, `currency`, `amount_minor` flattened into columns
- `docs/local/app_crashes.csv` — full crash logs with stack traces

---

## 3. Ready-to-Paste SQL Queries (Supabase → SQL Editor)

**Where users spend time / get stuck (Screen views):**
```sql
SELECT properties->>'screen' AS screen, platform, COUNT(*) AS views, COUNT(DISTINCT distinct_id) AS users
FROM public.analytics_events
WHERE event = 'screen_viewed'
GROUP BY 1, 2 ORDER BY views DESC;
```

**Which payment plans / token packs users click most:**
```sql
SELECT
  properties->>'product' AS product,
  properties->>'stage' AS stage,
  properties->>'currency' AS currency,
  COUNT(*) AS clicks,
  COUNT(DISTINCT distinct_id) AS users
FROM public.analytics_events
WHERE event = 'checkout_clicked'
GROUP BY 1, 2, 3 ORDER BY clicks DESC;
```

**Recent crashes & errors (to share for fixes):**
```sql
SELECT created_at, platform, app_version, screen, source, is_fatal, message, left(stack, 300) AS stack_preview
FROM public.app_crashes
ORDER BY created_at DESC
LIMIT 50;
```

**Overall funnel (Open → Onboard → Reading → Paywall → Checkout):**
```sql
SELECT event, COUNT(*) AS total, COUNT(DISTINCT distinct_id) AS unique_users
FROM public.analytics_events
GROUP BY event ORDER BY total DESC;
```
