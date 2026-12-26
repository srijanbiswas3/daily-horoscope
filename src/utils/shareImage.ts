import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/**
 * Captures a React Native view as a crisp PNG and opens the native share sheet
 * (Instagram Stories, WhatsApp Status, X, Save Image, etc.).
 * Returns `true` when image sharing succeeded, or `false` to let callers fall back to text/copy.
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

    const uri = await captureRef(viewRef, {
      format: 'png',
      quality: 0.95,
      result: 'tmpfile',
    });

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
 * Downloads a remote image URL (e.g. a daily meme) to cache and opens the native share sheet
 * so users can share or save the image directly without any added watermark.
 */
export async function shareRemoteImage(
  remoteUrl: string,
  dialogTitle: string
): Promise<boolean> {
  if (!remoteUrl) return false;

  if (Platform.OS === 'web') {
    try {
      const link = document.createElement('a');
      link.href = remoteUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = 'astrology-meme.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    } catch {
      return false;
    }
  }

  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return false;

    const cleanPath = remoteUrl.split('?')[0].toLowerCase();
    const ext = cleanPath.endsWith('.jpg') || cleanPath.endsWith('.jpeg')
      ? 'jpg'
      : cleanPath.endsWith('.webp')
      ? 'webp'
      : 'png';
    const mimeType =
      ext === 'jpg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
    const dest = new File(Paths.cache, `astrodrop-meme-${Date.now()}.${ext}`);
    const downloaded = await File.downloadFileAsync(remoteUrl, dest, {
      idempotent: true,
    });

    await Sharing.shareAsync(downloaded.uri, {
      dialogTitle,
      mimeType,
      UTI: ext === 'jpg' ? 'public.jpeg' : ext === 'webp' ? 'org.webmproject.webp' : 'public.png',
    });
    return true;
  } catch {
    return false;
  }
}
