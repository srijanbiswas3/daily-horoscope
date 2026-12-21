import { Platform } from 'react-native';

export type AppCurrency = 'INR' | 'USD';

export interface ProductPricing {
  inrPaise: number;
  usdCents: number;
  suffix: string;
}

export const PRODUCT_PRICING: Record<string, ProductPricing> = {
  combo_annual: { inrPaise: 119900, usdCents: 5999, suffix: ' / yr' },
  combo_starter: { inrPaise: 29900, usdCents: 1499, suffix: '' },
  combo_monthly: { inrPaise: 19900, usdCents: 999, suffix: ' / mo' },
  pack_10: { inrPaise: 4900, usdCents: 199, suffix: '' },
  pack_30: { inrPaise: 9900, usdCents: 499, suffix: '' },
  pack_100: { inrPaise: 24900, usdCents: 1299, suffix: '' },
};

/**
 * Returns 'INR' by default (including India timezones/locales),
 * and 'USD' only when device timezone/locale clearly indicates outside India.
 */
export function detectAppCurrency(): AppCurrency {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions();
    const tz = (resolved.timeZone || '').toLowerCase();
    const locale = (resolved.locale || '').toLowerCase();

    if (
      tz === 'asia/kolkata' ||
      tz === 'asia/calcutta' ||
      tz.includes('india') ||
      locale.endsWith('-in') ||
      locale.includes('_in')
    ) {
      return 'INR';
    }

    if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      const lang = (navigator.language || '').toLowerCase();
      if (lang.endsWith('-in')) return 'INR';
    }

    // If timezone is explicitly non-India and valid, show USD
    if (tz && tz.includes('/') && !tz.startsWith('etc/')) {
      return 'USD';
    }
  } catch {
    // Fall through to default INR
  }
  return 'INR';
}

export function getProductMinorAmount(productId: string, currency: AppCurrency): number {
  const entry = PRODUCT_PRICING[productId];
  if (!entry) return 0;
  return currency === 'INR' ? entry.inrPaise : entry.usdCents;
}

export function getMinStripeAmount(currency: AppCurrency): number {
  // Stripe minimums: ₹50 (5000 paise) in INR, $0.50 (50 cents) in USD
  return currency === 'INR' ? 5000 : 50;
}

export function formatMinorPrice(
  amountMinor: number,
  currency: AppCurrency,
  suffix = ''
): string {
  const major = amountMinor / 100;
  if (currency === 'INR') {
    const isWhole = Number.isInteger(major);
    const formatted = major.toLocaleString('en-IN', {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return `₹${formatted}${suffix}`;
  }
  return `$${major.toFixed(2)}${suffix}`;
}
