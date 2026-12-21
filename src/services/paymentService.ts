import { Linking, Platform } from 'react-native';
import { getSupabaseClient } from '../lib/supabase';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';

export interface CheckoutSessionResult {
  gatewayConfigured: boolean;
  checkoutUrl?: string;
  error?: string;
}

function getCheckoutEndpoint(): string {
  const configuredBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '/api/create-checkout';
    }
  }
  if (configuredBase) {
    return `${configuredBase.replace(/\/$/, '')}/api/create-checkout`;
  }
  return 'https://astrodrop-app.vercel.app/api/create-checkout';
}

export async function startPaymentGatewayCheckout(params: {
  productId: string;
  currency?: 'INR' | 'USD';
  couponCode?: string;
  streakDays?: number;
}): Promise<CheckoutSessionResult> {
  if (
    Platform.OS !== 'web' &&
    process.env.EXPO_PUBLIC_ALLOW_WEB_CHECKOUT_ON_NATIVE !== 'true'
  ) {
    return {
      gatewayConfigured: false,
      error:
        'Mobile store builds require native In-App Purchases (Apple StoreKit / Google Play Billing). Use Web checkout or configure RevenueCat IAP keys before store submission.',
    };
  }

  const returnUrl =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.origin
      : 'https://astrodrop-app.vercel.app';

  let accessToken: string | undefined;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    accessToken = data.session?.access_token;
  }

  const response = await fetchWithTimeout(
    getCheckoutEndpoint(),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        productId: params.productId,
        currency: params.currency ?? 'INR',
        couponCode: params.couponCode,
        streakDays: params.streakDays,
        returnUrl,
      }),
    },
    10000,
    'Payment gateway timed out'
  );

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return {
      gatewayConfigured: false,
      error:
        'Payment gateway endpoint is not deployed yet. Push the latest code to GitHub/Vercel and add STRIPE_SECRET_KEY in Vercel Settings.',
    };
  }

  const data = (await response.json()) as CheckoutSessionResult;
  if (data.gatewayConfigured && data.checkoutUrl) {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = data.checkoutUrl;
    } else {
      await Linking.openURL(data.checkoutUrl);
    }
  }

  return data;
}
