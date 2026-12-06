export type AnalyticsEventName =
  | 'app_open'
  | 'onboarding_complete'
  | 'reading_viewed'
  | 'reading_feedback'
  | 'sign_explored'
  | 'share_tapped'
  | 'ai_question_asked';

const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? '';
const posthogHost =
  process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';

export function trackEvent(
  event: AnalyticsEventName,
  properties: Record<string, unknown> = {}
): void {
  if (!posthogKey) return;

  fetch(`${posthogHost.replace(/\/$/, '')}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: posthogKey,
      event,
      properties,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {
    // Never block UX on analytics failures
  });
}
