import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export interface ShareImageResult {
  ok: boolean;
  error?: string;
}

function normalizeFileUri(uri: string): string {
  const trimmed = uri.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith('file:///')) return trimmed;
  if (trimmed.startsWith('file:/')) {
    return trimmed.replace(/^file:\/+/, 'file:///');
  }
  if (trimmed.startsWith('/')) {
    return `file://${trimmed}`;
  }
  return trimmed;
}

function getImageFormat(url: string): { ext: 'jpg' | 'webp' | 'png'; mimeType: string; uti: string } {
  const cleanPath = url.split('?')[0].toLowerCase();
  if (cleanPath.endsWith('.jpg') || cleanPath.endsWith('.jpeg')) {
    return { ext: 'jpg', mimeType: 'image/jpeg', uti: 'public.jpeg' };
  }
  if (cleanPath.endsWith('.webp')) {
    return { ext: 'webp', mimeType: 'image/webp', uti: 'org.webmproject.webp' };
  }
  return { ext: 'png', mimeType: 'image/png', uti: 'public.png' };
}

/**
 * Captures a React Native view as a crisp PNG and opens the native share sheet
 * (Instagram Stories, WhatsApp Status, X, Save Image, etc.).
 */
export async function shareViewAsImage(
  viewRef: RefObject<ComponentRef<typeof View> | null>,
  dialogTitle: string
): Promise<boolean> {
  if (Platform.OS === 'web' || !viewRef.current) {
    return false;
  }

  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return false;

    const rawUri = await captureRef(viewRef, {
      format: 'png',
      quality: 0.95,
      result: 'tmpfile',
    });
    const uri = normalizeFileUri(rawUri);

    await Sharing.shareAsync(uri, {
      dialogTitle,
      mimeType: 'image/png',
      UTI: 'public.png',
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Shares a remote image (e.g., daily meme) as an ACTUAL image file with zero added watermark.
 * On native: tries downloading the original file first, then falls back to capturing the
 * already-rendered image view via view-shot so image sharing still works even if a CDN blocks
 * direct download.
 * On web: uses Web Share API with files when supported, otherwise triggers a file download.
 */
export async function shareRemoteImage(
  remoteUrl: string,
  dialogTitle: string,
  fallbackViewRef?: RefObject<ComponentRef<typeof View> | null>
): Promise<ShareImageResult> {
  if (!remoteUrl) {
    return { ok: false, error: 'No image URL available.' };
  }

  const { ext, mimeType, uti } = getImageFormat(remoteUrl);

  if (Platform.OS === 'web') {
    try {
      const response = await fetch(remoteUrl);
      if (response.ok) {
        const blob = await response.blob();
        const fileName = `astrodrop-meme.${ext}`;
        const file = new globalThis.File([blob], fileName, { type: blob.type || mimeType });
        if (
          typeof navigator !== 'undefined' &&
          'share' in navigator &&
          'canShare' in navigator &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({ files: [file], title: dialogTitle });
          return { ok: true };
        }
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        return { ok: true };
      }
    } catch {
      // Fall through to opening the image directly in a new tab
    }
    try {
      window.open(remoteUrl, '_blank', 'noopener,noreferrer');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not download meme image in this browser.' };
    }
  }

  const canShare = await Sharing.isAvailableAsync().catch(() => false);
  if (!canShare) {
    return { ok: false, error: 'Image sharing is not available on this device.' };
  }

  let lastError = 'Could not prepare image for sharing.';

  // Attempt 1: Download original remote file into cache dir and share with expo-sharing
  try {
    const dest = new File(Paths.cache, `astrodrop-meme-${Date.now()}.${ext}`);
    const downloaded = await File.downloadFileAsync(remoteUrl, dest, {
      idempotent: true,
    });
    const uri = normalizeFileUri(downloaded.uri);
    if (downloaded.exists && uri.startsWith('file:///')) {
      await Sharing.shareAsync(uri, {
        dialogTitle,
        mimeType,
        UTI: uti,
      });
      return { ok: true };
    }
    lastError = 'Downloaded image file was empty.';
  } catch (err) {
    lastError = err instanceof Error ? err.message : lastError;
  }

  // Attempt 2: Capture the already-rendered meme image view directly (zero extra network call!)
  if (fallbackViewRef?.current) {
    try {
      const rawUri = await captureRef(fallbackViewRef, {
        format: 'png',
        quality: 0.95,
        result: 'tmpfile',
      });
      const uri = normalizeFileUri(rawUri);
      await Sharing.shareAsync(uri, {
        dialogTitle,
        mimeType: 'image/png',
        UTI: 'public.png',
      });
      return { ok: true };
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError;
    }
  }

  return { ok: false, error: lastError };
}
