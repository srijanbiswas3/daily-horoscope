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
import type { DailyHoroscopeWidgetProps } from './DailyHoroscopeWidget.types';

const DailyHoroscopeWidget = createWidget<DailyHoroscopeWidgetProps>(
  'DailyHoroscopeWidget',
  (props, environment: WidgetEnvironment) => {
    'widget';
    const signName = props?.signName || 'Daily Horoscope';
    const streak = props?.streak ?? 0;
    const teaserLine =
      props?.teaserLine || 'Tap to view today’s horoscope...';
    const deepLinkUrl = props?.deepLinkUrl || 'dailyhoroscope://today?from=widget';
    const isSmall = environment.widgetFamily === 'systemSmall';
    const isAccessory = environment.widgetFamily === 'accessoryRectangular';

    if (isAccessory) {
      return (
        <VStack
          alignment="leading"
          spacing={2}
          modifiers={[widgetURL(deepLinkUrl)]}
        >
          <Text modifiers={[font({ size: 13, weight: 'bold' }), lineLimit(1)]}>
            {`${signName} · 🔥 ${streak}d`}
          </Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), lineLimit(1)]}>
            {teaserLine}
          </Text>
        </VStack>
      );
    }

    return (
      <VStack
        alignment="leading"
        spacing={isSmall ? 6 : 8}
        modifiers={[
          padding({ all: 4 }),
          containerBackground('#09071A', 'widget'),
          widgetURL(deepLinkUrl),
        ]}
      >
        <HStack alignment="center">
          <Text
            modifiers={[
              font({ size: 12, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
              lineLimit(1),
            ]}
          >
            {`${signName.toUpperCase()} · TODAY`}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 12, weight: 'semibold' }),
              foregroundStyle('#F5EFE6'),
            ]}
          >
            {`🔥 ${streak}d`}
          </Text>
        </HStack>

        <Spacer />

        <Text
          modifiers={[
            font({ size: isSmall ? 12 : 13, weight: 'medium' }),
            foregroundStyle('#F5EFE6'),
            lineLimit(1),
          ]}
        >
          {teaserLine}
        </Text>
      </VStack>
    );
  },
  {
    signName: 'Daily Horoscope',
    streak: 0,
    moonSummary: '🌙 Today',
    teaserLine: 'Tap to view today’s horoscope...',
    deepLinkUrl: 'dailyhoroscope://today?from=widget',
  }
);

export default DailyHoroscopeWidget;
