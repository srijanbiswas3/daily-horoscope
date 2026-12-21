import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

const TURNSTILE_SITE_KEY =
  process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';

/**
 * Returns true when Cloudflare Turnstile should be completed before email auth.
 * Active automatically on Web once EXPO_PUBLIC_TURNSTILE_SITE_KEY is configured.
 * (Native Android/iOS Turnstile requires adding react-native-webview before enabling globally in Supabase.)
 */
export function isTurnstileActive(): boolean {
  return Platform.OS === 'web' && TURNSTILE_SITE_KEY.length > 0;
}

interface TurnstileWidgetProps {
  resetNonce?: number;
  onVerify: (token: string | null) => void;
}

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'dark' | 'light' | 'auto';
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  remove?: (widgetId: string) => void;
  reset?: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function TurnstileWidget({ resetNonce = 0, onVerify }: TurnstileWidgetProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    if (!isTurnstileActive() || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let cancelled = false;

    const mountWidget = () => {
      if (cancelled || !hostRef.current || !window.turnstile) return;
      if (widgetIdRef.current && window.turnstile.reset) {
        onVerifyRef.current(null);
        window.turnstile.reset(widgetIdRef.current);
        return;
      }
      widgetIdRef.current = window.turnstile.render(hostRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'dark',
        callback: (token) => onVerifyRef.current(token),
        'expired-callback': () => onVerifyRef.current(null),
        'error-callback': () => onVerifyRef.current(null),
      });
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-astrodrop-turnstile="1"]'
    );

    if (window.turnstile) {
      mountWidget();
    } else if (existingScript) {
      existingScript.addEventListener('load', mountWidget, { once: true });
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.setAttribute('data-astrodrop-turnstile', '1');
      script.addEventListener('load', mountWidget, { once: true });
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [resetNonce]);

  if (!isTurnstileActive()) {
    return null;
  }

  return (
    <View style={styles.container}>
      {React.createElement('div', { ref: hostRef })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 65,
  },
});
