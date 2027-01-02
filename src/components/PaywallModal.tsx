import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getSupabaseClient } from '../lib/supabase';
import { trackCheckoutClick, trackEvent } from '../services/analyticsService';
import { startPaymentGatewayCheckout } from '../services/paymentService';
import { getConfiguredCouponCode, isDevMode, PlanTier } from '../services/subscriptionService';
import {
  detectAppCurrency,
  formatMinorPrice,
  getMinStripeAmount,
  getProductMinorAmount,
  PRODUCT_PRICING,
  REGULAR_PACK_PRICING,
} from '../utils/currency';
import { COLORS, CosmicTheme, getThemeInk } from '../theme/colors';
import { FONTS } from '../theme/fonts';
import { useLanguage } from '../context/LanguageContext';
import { useCosmicTheme } from '../theme/ThemeContext';
import { CosmicBackdrop } from './CosmicBackdrop';
import { CosmicTokenIcon } from './CosmicIcons';
import { LegalModal, LegalTab } from './LegalModal';
import { TokenGuideModal } from './TokenGuideModal';

interface PaywallModalProps {
  visible: boolean;
  initialMode?: 'store' | 'tokens';
  currentPlan: PlanTier;
  tokensBalance: number;
  currentStreak: number;
  isSignedIn?: boolean;
  onRequestAuth?: () => void;
  onClose: () => void;
  onRedeemSuccess: (result: { activatePlus: boolean; bonusTokens: number }) => Promise<void>;
}

interface PendingCheckout {
  productId: string;
  kind: 'combo' | 'tokens';
  title: string;
  price: string;
  amountCents: number;
  suffix: string;
  activatePlus: boolean;
  bonusTokens: number;
}

interface AppliedCoupon {
  code: string;
  discountPercent: number;
  replacesLoyalty?: boolean;
}

const COMBO_BUNDLES = [
  {
    id: 'combo_annual',
    title: 'Cosmic Annual Bundle',
    badge: 'BEST VALUE',
    bonusTokens: 50,
    subtitle: 'All Plus features + 50 Cosmic Tokens + 3-day free trial',
  },
  {
    id: 'combo_starter',
    title: 'Starter Launch Pack',
    badge: '1-TIME COMBO',
    bonusTokens: 40,
    subtitle: '1 Month Plus access + 40 Cosmic Tokens',
  },
  {
    id: 'combo_monthly',
    title: 'Plus Monthly Pass',
    badge: 'FLEXIBLE',
    bonusTokens: 15,
    subtitle: 'All Plus features + 15 Cosmic Tokens every month',
  },
] as const;

const TOKEN_PACKS = [
  { id: 'pack_5', tokens: 5, tag: '50% OFF' },
  { id: 'pack_10', tokens: 10, tag: 'Pocket' },
  { id: 'pack_30', tokens: 30, tag: 'Popular' },
  { id: 'pack_100', tokens: 100, tag: 'Mega Vault' },
] as const;

export function PaywallModal({
  visible,
  initialMode = 'store',
  currentPlan,
  tokensBalance,
  currentStreak,
  isSignedIn = false,
  onRequestAuth,
  onClose,
  onRedeemSuccess,
}: PaywallModalProps) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  const styles = useMemo(() => makeStyles(theme, ink), [theme, ink]);
  const { language, t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight ?? 28 : 16
  );
  const bottomInset = Math.max(insets.bottom, 16);
  const [selectedCombo, setSelectedCombo] = useState<string>('combo_annual');
  const [selectedPack, setSelectedPack] = useState<string>('pack_30');
  const [viewMode, setViewMode] = useState<'store' | 'tokens'>(initialMode);
  const [checkout, setCheckout] = useState<PendingCheckout | null>(null);
  const [showCouponInput, setShowCouponInput] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [showTokenGuide, setShowTokenGuide] = useState(false);

  useEffect(() => {
    if (visible) {
      setViewMode(initialMode);
      setCheckout(null);
      setGatewayNotice(null);
      setCouponError(null);
      trackEvent('paywall_opened', { currentPlan, tokensBalance, mode: initialMode });
    }
  }, [visible, initialMode]);

  const [currency] = useState(() => detectAppCurrency());
  const hasLoyaltyDiscount = currentStreak >= 20;
  const activeCombo =
    COMBO_BUNDLES.find((b) => b.id === selectedCombo) ?? COMBO_BUNDLES[0];
  const activeComboBaseMinor = getProductMinorAmount(activeCombo.id, currency);
  const activeComboSuffix = PRODUCT_PRICING[activeCombo.id]?.suffix ?? '';
  const activeComboDisplayPrice = formatMinorPrice(
    hasLoyaltyDiscount ? Math.round(activeComboBaseMinor * 0.75) : activeComboBaseMinor,
    currency,
    activeComboSuffix
  );
  const activePack =
    TOKEN_PACKS.find((p) => p.id === selectedPack) ?? TOKEN_PACKS[1];
  const activePackMinor = getProductMinorAmount(activePack.id, currency);
  const activePackDisplayPrice = formatMinorPrice(activePackMinor, currency);

  const startComboCheckout = () => {
    setGatewayNotice(null);
    setCouponError(null);
    setAppliedCoupon(null);
    trackCheckoutClick({
      productId: activeCombo.id,
      kind: 'combo',
      stage: 'selected',
      currency,
      amountMinor: activeComboBaseMinor,
    });
    setCheckout({
      productId: activeCombo.id,
      kind: 'combo',
      title: activeCombo.title,
      price: activeComboDisplayPrice,
      amountCents: activeComboBaseMinor,
      suffix: activeComboSuffix,
      activatePlus: true,
      bonusTokens: activeCombo.bonusTokens,
    });
  };

  const startTokenCheckout = () => {
    setGatewayNotice(null);
    setCouponError(null);
    setAppliedCoupon(null);
    trackCheckoutClick({
      productId: activePack.id,
      kind: 'tokens',
      stage: 'selected',
      currency,
      amountMinor: activePackMinor,
    });
    setCheckout({
      productId: activePack.id,
      kind: 'tokens',
      title: `${activePack.tokens} Cosmic Tokens`,
      price: activePackDisplayPrice,
      amountCents: activePackMinor,
      suffix: '',
      activatePlus: false,
      bonusTokens: activePack.tokens,
    });
  };

  const handleApplyCoupon = async () => {
    if (!checkout || couponBusy) return;
    const trimmed = couponCode.trim().toUpperCase();
    if (!trimmed) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    if (isDevMode()) {
      const devCode = getConfiguredCouponCode();
      if (devCode && trimmed === devCode) {
        setCouponError(null);
        await onRedeemSuccess({
          activatePlus: checkout.activatePlus,
          bonusTokens: checkout.bonusTokens,
        });
        setCheckout(null);
        setCouponCode('');
        setAppliedCoupon(null);
        setShowCouponInput(false);
        onClose();
        return;
      }
    }

    if (!isSignedIn) {
      setAppliedCoupon(null);
      setCouponError('Please sign in first to apply a coupon code.');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setCouponError('Coupon verification is unavailable right now.');
      return;
    }

    setCouponBusy(true);
    setCouponError(null);
    setGatewayNotice(null);
    try {
      const { data, error } = await client.rpc('validate_coupon_code', {
        p_code: trimmed,
        p_product_id: checkout.productId,
      });
      if (error) {
        setAppliedCoupon(null);
        setCouponError(error.message || 'Could not verify coupon code.');
        return;
      }
      const res = data as {
        ok?: boolean;
        code?: string;
        discountPercent?: number;
        replacesLoyalty?: boolean;
        error?: string;
      } | null;
      if (!res?.ok || !res.code || typeof res.discountPercent !== 'number') {
        setAppliedCoupon(null);
        setCouponError(res?.error || 'Coupon code is invalid or no longer active.');
        return;
      }
      setAppliedCoupon({
        code: res.code,
        discountPercent: res.discountPercent,
        replacesLoyalty: res.replacesLoyalty,
      });
      trackEvent('coupon_applied', {
        discountPercent: res.discountPercent,
        productId: checkout.productId,
      });
      setCouponCode(res.code);
      setShowCouponInput(false);
    } catch {
      setAppliedCoupon(null);
      setCouponError('Unable to verify coupon right now.');
    } finally {
      setCouponBusy(false);
    }
  };

  const handleClose = () => {
    setCheckout(null);
    setShowCouponInput(false);
    setCouponCode('');
    setCouponError(null);
    setAppliedCoupon(null);
    setGatewayNotice(null);
    onClose();
  };

  const discountedTotalDisplay = checkout
    ? appliedCoupon
      ? formatMinorPrice(
          Math.max(
            getMinStripeAmount(currency),
            Math.round((checkout.amountCents * (100 - appliedCoupon.discountPercent)) / 100)
          ),
          currency,
          checkout.suffix
        )
      : checkout.price
    : '';

  const renderConfirmPopup = () => {
    if (!checkout) return null;
    return (
      <Modal
        visible
        transparent
        animationType="fade"
        accessibilityLabel="Checkout preview"
        onRequestClose={() => {
          setCheckout(null);
          setGatewayNotice(null);
          setAppliedCoupon(null);
          setCouponError(null);
        }}
      >
        <View style={[styles.popupBackdrop, { backgroundColor: ink.backdrop }]}>
          <View
            style={[
              styles.popupCard,
              {
                backgroundColor: ink.modalBg,
                borderColor: theme.accentBorder,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.popupEyebrow, { color: theme.accent }]}>
                  {checkout.activatePlus ? 'PLUS + TOKENS' : 'COSMIC TOKENS'}
                </Text>
                <Text style={[styles.plusTitle, { color: ink.primary }]}>
                  Confirm Purchase
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close confirmation popup"
                style={[
                  styles.popupCloseBtn,
                  { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
                ]}
                onPress={() => {
                  setCheckout(null);
                  setGatewayNotice(null);
                  setAppliedCoupon(null);
                  setCouponError(null);
                }}
              >
                <Ionicons name="close" size={18} color={ink.primary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.confirmSummaryBox,
                { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
              ]}
            >
              <Text style={[styles.confirmTitle, { color: ink.primary }]}>
                {checkout.title}
              </Text>
              <Text style={[styles.comboPrice, { color: theme.accent }]}>
                Total: {discountedTotalDisplay}
                {appliedCoupon ? ` (${appliedCoupon.discountPercent}% off)` : ''}
              </Text>
              <Text style={styles.confirmMeta}>
                {checkout.activatePlus
                  ? `Includes Plus Membership + ${checkout.bonusTokens} Cosmic Tokens`
                  : `Adds ${checkout.bonusTokens} Cosmic Tokens to your balance (${tokensBalance} → ${tokensBalance + checkout.bonusTokens})`}
              </Text>
            </View>

            {appliedCoupon ? (
              <View
                style={[
                  styles.appliedCouponRow,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                ]}
              >
                <Text style={[styles.appliedCouponText, { color: theme.accent }]}>
                  Coupon {appliedCoupon.code} applied (-{appliedCoupon.discountPercent}%)
                  {appliedCoupon.replacesLoyalty ? ' · replaces 25% streak rate' : ''}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove coupon"
                  onPress={() => {
                    setAppliedCoupon(null);
                    setCouponCode('');
                  }}
                >
                  <Text style={styles.removeCouponText}>Remove</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Have a coupon?"
                style={styles.couponToggle}
                onPress={() => {
                  setShowCouponInput((prev) => !prev);
                  setCouponError(null);
                }}
              >
                <Ionicons name="pricetag-outline" size={15} color={theme.accent} />
                <Text style={[styles.couponToggleText, { color: theme.accent }]}>
                  Have a coupon?
                </Text>
              </Pressable>
            )}

            {showCouponInput && !appliedCoupon ? (
              <View style={styles.couponBox}>
                <TextInput
                  style={styles.couponInput}
                  accessibilityLabel="Enter coupon code"
                  placeholder="Enter coupon code"
                  placeholderTextColor={ink.muted}
                  autoCapitalize="characters"
                  maxLength={32}
                  value={couponCode}
                  onChangeText={(text) => {
                    setCouponCode(text);
                    if (couponError) setCouponError(null);
                  }}
                />
                {couponError ? <Text style={styles.errorText}>{couponError}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Apply coupon code"
                  style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                  disabled={couponBusy}
                  onPress={handleApplyCoupon}
                >
                  <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
                    {couponBusy ? 'Checking...' : 'Apply Coupon'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {!isSignedIn && onRequestAuth ? (
              <>
                <View
                  style={[
                    styles.noticeBox,
                    { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                  ]}
                >
                  <Text style={styles.noticeText}>
                    Sign in before payment so your Plus plan & Cosmic Tokens stay synced across devices.
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign in to checkout"
                  style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                  onPress={() => {
                    trackCheckoutClick({
                      productId: checkout.productId,
                      kind: checkout.kind,
                      stage: 'signin_required',
                      currency,
                      amountMinor: checkout.amountCents,
                      couponCode: appliedCoupon?.code ?? null,
                    });
                    onRequestAuth();
                  }}
                >
                  <Ionicons name="log-in-outline" size={18} color={ink.btnInk} />
                  <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
                    Sign In to Checkout
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm and proceed to payment"
                style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                onPress={async () => {
                  trackCheckoutClick({
                    productId: checkout.productId,
                    kind: checkout.kind,
                    stage: 'confirm_clicked',
                    currency,
                    amountMinor: checkout.amountCents,
                    couponCode: appliedCoupon?.code ?? null,
                  });
                  setGatewayNotice('Connecting to payment gateway...');
                  try {
                    const res = await startPaymentGatewayCheckout({
                      productId: checkout.productId,
                      currency,
                      couponCode: appliedCoupon?.code,
                      streakDays: currentStreak,
                    });
                    if (!res.gatewayConfigured) {
                      setGatewayNotice(
                        res.error ||
                          `In-app checkout for ${checkout.title} (${discountedTotalDisplay}) isn’t active in this build yet. Earn free Cosmic Tokens daily in the meantime.`
                      );
                    } else if (res.error) {
                      setGatewayNotice(res.error);
                    }
                  } catch {
                    setGatewayNotice('Unable to reach payment gateway right now.');
                  }
                }}
              >
                <Ionicons name="card-outline" size={18} color={ink.btnInk} />
                <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
                  Confirm & Pay ({discountedTotalDisplay})
                </Text>
              </Pressable>
            )}

            {gatewayNotice ? (
              <View
                style={[
                  styles.noticeBox,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                ]}
              >
                <Text style={styles.noticeText}>{gatewayNotice}</Text>
              </View>
            ) : null}

            {isDevMode() ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Claim directly in development mode"
                style={[
                  styles.devClaimBtn,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accent },
                ]}
                onPress={async () => {
                  await onRedeemSuccess({
                    activatePlus: checkout.activatePlus,
                    bonusTokens: checkout.bonusTokens,
                  });
                  setCheckout(null);
                  setGatewayNotice(null);
                  onClose();
                }}
              >
                <Text style={[styles.devClaimText, { color: theme.accent }]}>
                  Claim Directly (Dev Mode)
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel checkout"
              style={styles.secondaryBtn}
              onPress={() => {
                setCheckout(null);
                setGatewayNotice(null);
                setAppliedCoupon(null);
                setCouponError(null);
              }}
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  };

  if (viewMode === 'tokens' && visible) {
    return (
      <>
        <Modal
          visible={visible}
          transparent
          animationType="fade"
          accessibilityLabel="Buy Cosmic Tokens"
          onRequestClose={handleClose}
        >
          <View style={[styles.popupBackdrop, { backgroundColor: ink.backdrop }]}>
            <View
              style={[
                styles.popupCard,
                {
                  backgroundColor: ink.modalBg,
                  borderColor: theme.accentBorder,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.tokenPopupHeader}>
                  <CosmicTokenIcon size={20} color={theme.accent} />
                  <Text style={[styles.plusTitle, { color: ink.primary }]}>
                    Buy Cosmic Tokens
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close buy tokens popup"
                  style={[
                    styles.popupCloseBtn,
                    { backgroundColor: ink.surfaceAlt, borderColor: ink.border },
                  ]}
                  onPress={handleClose}
                >
                  <Ionicons name="close" size={18} color={ink.primary} />
                </Pressable>
              </View>

              <View
                style={[
                  styles.balanceBanner,
                  { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder },
                ]}
              >
                <Text style={[styles.balanceBannerText, { color: theme.accent }]}>
                  🔥 Launch Offer: starts at {formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} · Balance: {tokensBalance}
                </Text>
              </View>

              <View style={styles.packsRow}>
                {TOKEN_PACKS.map((pack) => {
                  const active = selectedPack === pack.id;
                  const packPrice = formatMinorPrice(
                    getProductMinorAmount(pack.id, currency),
                    currency
                  );
                  const regEntry = REGULAR_PACK_PRICING[pack.id];
                  const regPrice = regEntry
                    ? formatMinorPrice(
                        currency === 'INR' ? regEntry.inrPaise : regEntry.usdCents,
                        currency
                      )
                    : null;
                  return (
                    <Pressable
                      key={pack.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${pack.tokens} tokens for ${packPrice}`}
                      style={[
                        styles.packTile,
                        active && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
                      ]}
                      onPress={() => setSelectedPack(pack.id)}
                    >
                      <Text style={[styles.packTag, { color: theme.accent }]}>{pack.tag}</Text>
                      <Text style={styles.packCount}>{pack.tokens}</Text>
                      <Text style={styles.packLabel}>Tokens</Text>
                      <View style={styles.packPriceRow}>
                        {regPrice ? (
                          <Text style={[styles.packRegPrice, { color: ink.muted }]}>{regPrice}</Text>
                        ) : null}
                        <Text style={[styles.packPrice, { color: theme.accent }]}>{packPrice}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Review selected token pack"
                style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                onPress={startTokenCheckout}
              >
                <CosmicTokenIcon size={16} color={ink.btnInk} />
                <Text style={[styles.primaryBtnText, { color: ink.btnInk }]}>
                  Buy {activePack.tokens} Tokens ({activePackDisplayPrice})
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View Plus bundles instead"
                style={styles.switchStoreLink}
                onPress={() => setViewMode('store')}
              >
                <Text style={[styles.switchStoreText, { color: theme.accent }]}>
                  Need unlimited access? View Plus bundles
                </Text>
                <Ionicons name="chevron-forward" size={14} color={theme.accent} />
              </Pressable>
            </View>
          </View>
        </Modal>
        {renderConfirmPopup()}
      </>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" accessibilityLabel="AstroDrop Cosmic Store" onRequestClose={handleClose}>
      <CosmicBackdrop>
        <View style={[styles.root, { paddingTop: topInset, paddingBottom: bottomInset }]}>
          <View style={styles.shell}>
            <View style={styles.topBar}>
              <Text style={[styles.topTitle, { color: ink.primary }]}>
                {t.paywall.title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close store modal"
                style={[
                  styles.closeBtn,
                  ink.isLight && { backgroundColor: ink.chipBg, borderWidth: 1, borderColor: ink.chipBorder },
                ]}
                onPress={handleClose}
              >
                <Ionicons name="close" size={22} color={ink.primary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <>
                  <View style={styles.currentCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.currentLabel}>{t.paywall.currentPlan}</Text>
                      <View style={[styles.currentBadge, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
                        <Text style={[styles.currentBadgeText, { color: theme.accent }]}>
                          {currentPlan === 'premium' ? t.paywall.plusActive : t.paywall.free}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.tokenSummaryRow}>
                      <CosmicTokenIcon size={15} color={theme.accent} />
                      <Text style={styles.currentMeta}>
                        {tokensBalance} Cosmic Tokens · Use for Ask the Stars Q&A, 24h Compatibility, Dosha reveals & Nebula themes.
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Open Tokens and Plus benefits guide"
                      style={styles.guideLinkRow}
                      onPress={() => setShowTokenGuide(true)}
                    >
                      <Ionicons name="book-outline" size={14} color={theme.accent} />
                      <Text style={[styles.guideLinkText, { color: theme.accent }]}>
                        How Tokens & Plus work
                      </Text>
                      <Ionicons name="chevron-forward" size={14} color={theme.accent} />
                    </Pressable>
                  </View>

                  <View style={styles.plusCard}>
                    <Text style={styles.plusTitle}>{t.paywall.comboBundles}</Text>
                    <View style={[styles.loyaltyBanner, { backgroundColor: theme.accentSoft, borderColor: theme.accentBorder }]}>
                      <Text style={[styles.loyaltyText, { color: theme.accent }]}>
                        {hasLoyaltyDiscount
                          ? `🔥 20-Day Streak Unlocked: 25% Loyalty Discount applied!`
                          : `🔥 Streak: ${currentStreak}/20 days — reach 20 days for 25% OFF Plus!`}
                      </Text>
                    </View>
                    <View style={styles.featuresList}>
                      <FeatureLine
                        text={
                          language === 'hi'
                            ? 'व्यक्तिगत कॉस्मिक सार, ज्योतिषीय आधार और जीवन क्षेत्र विश्लेषण'
                            : language === 'bn'
                            ? 'ব্যক্তিগত কসমিক সারসংক্ষেপ, জ্যোতিষ ভিত্তি ও জীবন ক্ষেত্র বিশ্লেষণ'
                            : language === 'mr'
                            ? 'वैयक्तिक कॉस्मिक सारांश, ज्योतिषीय आधार आणि जीवन क्षेत्र विश्लेषण'
                            : language === 'ta'
                            ? 'தனிப்பயன் காஸ்மிக் சுருக்கம், ஜோதிட ஆதாரம் & வாழ்க்கை பகுதிகள்'
                            : language === 'gu'
                            ? 'વ્યક્તિગત કોસ્મિક સાર, જ્યોતિષીય આધાર અને જીવન ક્ષેત્ર વિશ્લેષણ'
                            : 'Personalized Cosmic Vibe Check, Receipts & Area Insights'
                        }
                      />
                      <FeatureLine
                        text={
                          language === 'hi'
                            ? 'Vedic Dosha, Shani Sade Sati और सभी 5 जीवन क्षेत्र अनलॉक'
                            : language === 'bn'
                            ? 'Vedic Dosha, Shani Sade Sati ও সব ৫টি জীবন ক্ষেত্র আনলক'
                            : language === 'mr'
                            ? 'Vedic Dosha, Shani Sade Sati आणि सर्व ५ जीवन क्षेत्रे अनलॉक'
                            : language === 'ta'
                            ? 'Vedic Dosha, Shani Sade Sati & 5 வாழ்க்கை பகுதிகள் திறப்பு'
                            : language === 'gu'
                            ? 'Vedic Dosha, Shani Sade Sati અને બધા 5 જીવન ક્ષેત્રો અનલોક'
                            : 'Vedic Dosha, Sade Sati & All 5 Life-Area Insights'
                        }
                      />
                      <FeatureLine
                        text={
                          language === 'hi'
                            ? 'असीमित राशि मिलान + बोनस Cosmic Tokens'
                            : language === 'bn'
                            ? 'সীমাহীন রাশি মিলন + বোনাস Cosmic Tokens'
                            : language === 'mr'
                            ? 'अमर्याद राशी जुळवणी + बोनस Cosmic Tokens'
                            : language === 'ta'
                            ? 'வரம்பற்ற ராசி பொருத்தம் + போனஸ் Cosmic Tokens'
                            : language === 'gu'
                            ? 'અમર્યાદિત રાશિ મિલન + બોનસ Cosmic Tokens'
                            : 'Unlimited Sign Compatibility + Bonus Cosmic Tokens'
                        }
                      />
                    </View>

                    <View style={styles.comboList}>
                      {COMBO_BUNDLES.map((bundle) => {
                        const active = selectedCombo === bundle.id;
                        const minor = getProductMinorAmount(bundle.id, currency);
                        const displayPrice = formatMinorPrice(
                          hasLoyaltyDiscount ? Math.round(minor * 0.75) : minor,
                          currency,
                          PRODUCT_PRICING[bundle.id]?.suffix ?? ''
                        );
                        return (
                          <Pressable
                            key={bundle.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Select ${bundle.title} for ${displayPrice}`}
                            style={[
                              styles.comboTile,
                              active && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
                            ]}
                            onPress={() => setSelectedCombo(bundle.id)}
                          >
                            <View
                              style={[
                                styles.comboBadgePill,
                                { backgroundColor: theme.accent },
                              ]}
                            >
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.comboBadgeText,
                                  { color: theme.isLight ? '#FFFFFF' : theme.bg },
                                ]}
                              >
                                {bundle.badge}
                              </Text>
                            </View>
                            <View style={styles.rowBetween}>
                              <Text style={styles.comboName}>{bundle.title}</Text>
                              <Text style={[styles.comboPrice, { color: theme.accent }]}>{displayPrice}</Text>
                            </View>
                            <Text style={styles.comboSub}>{bundle.subtitle}</Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Review selected combo bundle"
                      style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
                      onPress={startComboCheckout}
                    >
                      <Ionicons name="card-outline" size={18} color={theme.isLight ? '#FFFFFF' : theme.bg} />
                      <Text style={[styles.primaryBtnText, { color: theme.isLight ? '#FFFFFF' : theme.bg }]}>
                        Continue ({activeComboDisplayPrice})
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.plusCard}>
                    <Text style={styles.plusTitle}>{t.paywall.tokenPacks}</Text>
                    <Text style={styles.currentMeta}>
                      {language === 'hi'
                        ? `🔥 लॉन्च ऑफ़र: केवल ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} से शुरू — बिना सब्सक्रिप्शन के कभी भी टोकन लें।`
                        : language === 'bn'
                        ? `🔥 লঞ্চ অফার: মাত্র ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} থেকে শুরু — সাবস্ক্রিপশন ছাড়াই টোকেন যোগ করুন।`
                        : language === 'mr'
                        ? `🔥 लॉन्च ऑफर: फक्त ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} पासून सुरू — सबस्क्रिप्शनशिवाय कधीही टोकन घ्या.`
                        : language === 'ta'
                        ? `🔥 அறிமுக சலுகை: வெறும் ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} முதல் — சந்தா இன்றி டோக்கன்களைச் சேர்க்கலாம்.`
                        : language === 'gu'
                        ? `🔥 લોન્ચ ઓફર: માત્ર ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} થી શરૂ — સબ્સ્ક્રિપ્શન વગર ટોકન લો.`
                        : `🔥 Launch Offer: token packs start at just ${formatMinorPrice(getProductMinorAmount('pack_5', currency), currency)} (50% OFF) — no subscription needed.`}
                    </Text>

                    <View style={styles.packsRow}>
                      {TOKEN_PACKS.map((pack) => {
                        const active = selectedPack === pack.id;
                        const packPrice = formatMinorPrice(
                          getProductMinorAmount(pack.id, currency),
                          currency
                        );
                        const regEntry = REGULAR_PACK_PRICING[pack.id];
                        const regPrice = regEntry
                          ? formatMinorPrice(
                              currency === 'INR' ? regEntry.inrPaise : regEntry.usdCents,
                              currency
                            )
                          : null;
                        return (
                          <Pressable
                            key={pack.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Select ${pack.tokens} tokens for ${packPrice}`}
                            style={[
                              styles.packTile,
                              active && { borderColor: theme.accent, backgroundColor: theme.accentSoft },
                            ]}
                            onPress={() => setSelectedPack(pack.id)}
                          >
                            <Text style={[styles.packTag, { color: theme.accent }]}>{pack.tag}</Text>
                            <Text style={styles.packCount}>{pack.tokens}</Text>
                            <Text style={styles.packLabel}>Tokens</Text>
                            <View style={styles.packPriceRow}>
                              {regPrice ? (
                                <Text style={[styles.packRegPrice, { color: ink.muted }]}>{regPrice}</Text>
                              ) : null}
                              <Text style={[styles.packPrice, { color: theme.accent }]}>{packPrice}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Review selected token pack"
                      style={styles.secondaryBtn}
                      onPress={startTokenCheckout}
                    >
                      <Text style={styles.secondaryBtnText}>
                        Buy {activePack.tokens} Tokens ({activePackDisplayPrice})
                      </Text>
                    </Pressable>
                  </View>
                </>

              <View style={styles.legalFooter}>
                <Text style={[styles.legalRenewalNote, { color: ink.muted }]}>
                  {t.paywall.renewalNote}
                </Text>
                <View style={styles.legalLinksRow}>
                  <Pressable onPress={() => setLegalTab('privacy')}>
                    <Text style={[styles.legalLink, { color: ink.secondary }]}>Privacy Policy</Text>
                  </Pressable>
                  <Text style={[styles.legalDot, { color: ink.muted }]}>·</Text>
                  <Pressable onPress={() => setLegalTab('terms')}>
                    <Text style={[styles.legalLink, { color: ink.secondary }]}>Terms</Text>
                  </Pressable>
                  <Text style={[styles.legalDot, { color: ink.muted }]}>·</Text>
                  <Pressable onPress={() => setLegalTab('disclaimer')}>
                    <Text style={[styles.legalLink, { color: ink.secondary }]}>Disclaimer</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
        <LegalModal
          visible={legalTab !== null}
          initialTab={legalTab ?? 'terms'}
          onClose={() => setLegalTab(null)}
        />
        <TokenGuideModal
          visible={showTokenGuide}
          currentPlan={currentPlan}
          tokensBalance={tokensBalance}
          currentStreak={currentStreak}
          onClose={() => setShowTokenGuide(false)}
        />
        {renderConfirmPopup()}
      </CosmicBackdrop>
    </Modal>
  );
}

function FeatureLine({ text }: { text: string }) {
  const { theme } = useCosmicTheme();
  const ink = getThemeInk(theme);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Ionicons name="checkmark-circle" size={16} color={theme.accent} />
      <Text style={{ flex: 1, fontSize: 13, color: ink.secondary, lineHeight: 18 }}>{text}</Text>
    </View>
  );
}

function makeStyles(theme: CosmicTheme, ink: ReturnType<typeof getThemeInk>) {
  return StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  topTitle: {
    fontFamily: FONTS.display,
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.1,
    color: ink.primary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ink.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  currentCard: {
    backgroundColor: ink.surface,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  currentLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: ink.primary,
  },
  currentBadge: {
    backgroundColor: theme.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.accent,
  },
  currentMeta: {
    flex: 1,
    fontSize: 13,
    color: ink.secondary,
    lineHeight: 18,
  },
  tokenSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  guideLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingTop: 4,
    paddingVertical: 2,
  },
  guideLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  plusCard: {
    backgroundColor: ink.surface,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  plusTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: ink.primary,
  },
  loyaltyBanner: {
    backgroundColor: theme.accentSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  loyaltyText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.accent,
  },
  featuresList: {
    gap: 6,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: ink.secondary,
    lineHeight: 18,
  },
  comboList: {
    gap: 8,
  },
  comboTile: {
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  comboTileActive: {
    borderColor: theme.accent,
    backgroundColor: theme.accentSoft,
  },
  comboLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  comboBadgePill: {
    alignSelf: 'flex-start',
    backgroundColor: theme.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  comboBadgeText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: ink.btnInk,
    textAlign: 'center',
    includeFontPadding: false,
  },
  comboName: {
    fontSize: 14,
    fontWeight: '700',
    color: ink.primary,
    flex: 1,
    minWidth: 0,
  },
  comboPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
    flexShrink: 0,
  },
  comboSub: {
    fontSize: 12,
    color: ink.secondary,
  },
  couponToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  couponToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.accent,
    textDecorationLine: 'underline',
  },
  couponBox: {
    gap: 10,
  },
  appliedCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accent,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  appliedCouponText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: theme.accent,
  },
  removeCouponText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.error,
    textDecorationLine: 'underline',
  },
  couponInput: {
    minHeight: 46,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: ink.primary,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    backgroundColor: theme.accent,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: ink.btnInk,
  },
  packsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  packTile: {
    width: '48%',
    flexGrow: 1,
    minWidth: 120,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  packTileActive: {
    borderColor: theme.accent,
    backgroundColor: theme.accentSoft,
  },
  packTag: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.accent,
    textTransform: 'uppercase',
  },
  packCount: {
    fontSize: 20,
    fontWeight: '800',
    color: ink.primary,
  },
  packLabel: {
    fontSize: 11,
    color: ink.muted,
  },
  packPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  packRegPrice: {
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  packPrice: {
    fontSize: 13.5,
    fontWeight: '800',
    color: ink.primary,
  },
  secondaryBtn: {
    minHeight: 46,
    backgroundColor: ink.surfaceAlt,
    borderWidth: 1,
    borderColor: ink.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: ink.primary,
  },
  noticeBox: {
    backgroundColor: theme.accentSoft,
    borderRadius: 12,
    padding: 12,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 19,
    color: ink.primary,
  },
  devClaimBtn: {
    minHeight: 46,
    backgroundColor: theme.accentSoft,
    borderWidth: 1,
    borderColor: theme.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devClaimText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
  },
  legalFooter: {
    gap: 8,
    paddingTop: 6,
    alignItems: 'center',
  },
  legalRenewalNote: {
    fontSize: 11.5,
    lineHeight: 16,
    color: ink.muted,
    textAlign: 'center',
  },
  legalLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  legalLink: {
    fontSize: 12,
    color: ink.secondary,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontSize: 12,
    color: ink.muted,
  },
  popupBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  popupCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  popupEyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  popupCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenPopupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  balanceBanner: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  balanceBannerText: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmSummaryBox: {
    borderRadius: 14,
    padding: 13,
    gap: 4,
  },
  confirmTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  confirmMeta: {
    fontSize: 12.5,
    lineHeight: 18,
    color: ink.secondary,
  },
  switchStoreLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  switchStoreText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  });
}
