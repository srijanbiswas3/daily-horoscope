import type { SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

export type NativeGoogleSignInOutcome = 'signed-in' | 'cancelled' | 'fallback-oauth';

let configuredWebClientId: string | null = null;

/**
 * Attempts native OS Google Sign-In on Android/iOS (`signInWithIdToken` into Supabase)
 * so mobile users see "Continue to AstroDrop" instead of the supabase.co browser URL.
 * Falls back cleanly to browser OAuth on Web or when `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is unset.
 */
export async function tryNativeGoogleSignIn(
  supabase: SupabaseClient
): Promise<NativeGoogleSignInOutcome> {
  if (Platform.OS === 'web') {
    return 'fallback-oauth';
  }

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  if (!webClientId) {
    return 'fallback-oauth';
  }

  // Lazy-require native module so web/Vercel bundles never pull native TurboModules.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nativeMod = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  const { GoogleSignin, isCancelledResponse, isErrorWithCode, isSuccessResponse, statusCodes } =
    nativeMod;

  if (configuredWebClientId !== webClientId) {
    GoogleSignin.configure({
      webClientId,
      ...(iosClientId ? { iosClientId } : {}),
    });
    configuredWebClientId = webClientId;
  }

  try {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) {
      return 'cancelled';
    }
    if (!isSuccessResponse(response) || !response.data?.idToken) {
      throw new Error('Google sign-in did not return an ID token.');
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: response.data.idToken,
    });
    if (error) {
      throw error;
    }

    return 'signed-in';
  } catch (err) {
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        return 'cancelled';
      }
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return 'fallback-oauth';
      }
    }
    throw err;
  }
}

/**
 * Clears the cached native Google Sign-In session on Android/iOS so returning users
 * can pick a different Google account after signing out or deleting their account.
 */
export async function nativeGoogleSignOut(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
    const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
    if (!webClientId) return;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nativeMod = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
    if (configuredWebClientId !== webClientId) {
      nativeMod.GoogleSignin.configure({
        webClientId,
        ...(iosClientId ? { iosClientId } : {}),
      });
      configuredWebClientId = webClientId;
    }
    await nativeMod.GoogleSignin.signOut();
  } catch {
    // Ignore if user signed in via email or native module isn't active
  }
}
