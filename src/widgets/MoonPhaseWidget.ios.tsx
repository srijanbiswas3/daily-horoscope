import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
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
    const deepLinkUrl = props?.deepLinkUrl || 'dailyhoroscope://today?from=moon_widget';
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
          containerBackground('#09071A', 'widget'),
          widgetURL(deepLinkUrl),
        ]}
      >
        <HStack alignment="center">
          <Text modifiers={[font({ size: 18 })]}>{moonEmoji}</Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 12, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
            ]}
          >
            {`🔥 ${streak}d`}
          </Text>
        </HStack>

        <Spacer />

        <Text
          modifiers={[
            font({ size: 13, weight: 'bold' }),
            foregroundStyle('#F5EFE6'),
            lineLimit(1),
          ]}
        >
          {moonName}
        </Text>
        <Text
          modifiers={[
            font({ size: 12, weight: 'medium' }),
            foregroundStyle('#D9D0EC'),
            lineLimit(1),
          ]}
        >
          {`${illuminationPct}% illuminated`}
        </Text>
      </VStack>
    );
  },
  {
    moonEmoji: '🌙',
    moonName: 'Lunar Phase',
    illuminationPct: 50,
    streak: 0,
    signName: 'Daily Horoscope',
    deepLinkUrl: 'dailyhoroscope://today?from=moon_widget',
  }
);

export default MoonPhaseWidget;
