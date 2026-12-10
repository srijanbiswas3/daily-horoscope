import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  lineLimit,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { MoonPhaseWidgetProps } from './MoonPhaseWidget.types';

const MoonPhaseWidget = createWidget<MoonPhaseWidgetProps>(
  'MoonPhaseWidget',
  (props, environment: WidgetEnvironment) => {
    'widget';
    const moonEmoji = props?.moonEmoji || '🌙';
    const moonName = props?.moonName || 'Lunar Phase';
    const illuminationPct = props?.illuminationPct ?? 50;
    const streak = props?.streak ?? 0;
    const deepLinkUrl = props?.deepLinkUrl || 'dailyhoroscope://explore?from=moon_widget';
    const isAccessory = environment.widgetFamily === 'accessoryRectangular';

    if (isAccessory) {
      return (
        <VStack
          alignment="leading"
          spacing={2}
          modifiers={[widgetURL(deepLinkUrl)]}
        >
          <Text modifiers={[font({ size: 13, weight: 'bold' }), lineLimit(1)]}>
            {`${moonEmoji} ${moonName}`}
          </Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), lineLimit(1)]}>
            {`${illuminationPct}% lit · 🔥 ${streak}d streak`}
          </Text>
        </VStack>
      );
    }

    return (
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[
          padding({ all: 4 }),
          containerBackground(
            {
              type: 'linearGradient',
              colors: ['#0B0820', '#181242', '#261C5E'],
              startPoint: { x: 0, y: 0 },
              endPoint: { x: 1, y: 1 },
            },
            'widget'
          ),
          widgetURL(deepLinkUrl),
        ]}
      >
        <HStack alignment="center">
          <Text modifiers={[font({ size: 22 })]}>{moonEmoji}</Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
              padding({ horizontal: 8, vertical: 4 }),
              background('#241A4E'),
              cornerRadius(999),
            ]}
          >
            {`🔥 ${streak}d`}
          </Text>
        </HStack>

        <Spacer />

        <VStack alignment="leading" spacing={2}>
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold' }),
              foregroundStyle('#B7AEE0'),
              lineLimit(1),
            ]}
          >
            LUNAR PHASE
          </Text>
          <Text
            modifiers={[
              font({ size: 14, weight: 'bold' }),
              foregroundStyle('#F5EFE6'),
              lineLimit(1),
            ]}
          >
            {moonName}
          </Text>
          <Text
            modifiers={[
              font({ size: 12, weight: 'medium' }),
              foregroundStyle('#E8C97A'),
              lineLimit(1),
            ]}
          >
            {`${illuminationPct}% illuminated`}
          </Text>
        </VStack>
      </VStack>
    );
  },
  {
    moonEmoji: '🌙',
    moonName: 'Lunar Phase',
    illuminationPct: 50,
    streak: 0,
    signName: 'Daily Horoscope',
    deepLinkUrl: 'dailyhoroscope://explore?from=moon_widget',
  }
);

export default MoonPhaseWidget;
