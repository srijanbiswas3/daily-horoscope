import { LayoutAnimation, Platform, UIManager } from 'react-native';

if (
  Platform.OS === 'android' &&
  typeof UIManager.setLayoutAnimationEnabledExperimental === 'function'
) {
  try {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  } catch {
    // Fabric / New Architecture handles LayoutAnimation automatically
  }
}

/**
 * Smoothly animates expand/collapse layout shifts (See more, Show/Hide meme, Dosha/Yoga lists)
 * across iOS and Android without breaking web or Fabric.
 */
export function animateLayoutTransition(): void {
  if (Platform.OS === 'web') return;
  try {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  } catch {
    // Ignore unsupported animation errors gracefully
  }
}
