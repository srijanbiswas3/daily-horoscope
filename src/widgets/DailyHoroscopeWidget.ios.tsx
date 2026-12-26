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
import type { DailyHoroscopeWidgetProps } from './DailyHoroscopeWidget.types';

const DailyHoroscopeWidget = createWidget<DailyHoroscopeWidgetProps>(
  'DailyHoroscopeWidget',
  (props, environment: WidgetEnvironment) => {
    'widget';
    const signName = props?.signName || 'AstroDrop';
    const streak = props?.streak ?? 0;
    const teaserLine =
      props?.teaserLine ||
      'Open AstroDrop once to load today’s personalized forecast.';
    const deepLinkUrl = props?.deepLinkUrl || 'astrodrop://today?from=widget';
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
        spacing={isSmall ? 8 : 10}
        modifiers={[
          padding({ all: 4 }),
          containerBackground(
            {
              type: 'linearGradient',
              colors: ['#09071A', '#1A113E', '#2A174F'],
              startPoint: { x: 0, y: 0 },
              endPoint: { x: 1, y: 1 },
            },
            'widget'
          ),
          widgetURL(deepLinkUrl),
        ]}
      >
        <HStack alignment="center">
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
              padding({ horizontal: 8, vertical: 4 }),
              background('#261B52'),
              cornerRadius(999),
              lineLimit(1),
            ]}
          >
            {`✦ ${signName.toUpperCase()}`}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              foregroundStyle('#F5EFE6'),
              padding({ horizontal: 8, vertical: 4 }),
              background('#221848'),
              cornerRadius(999),
            ]}
          >
            {`🔥 ${streak}d`}
          </Text>
        </HStack>

        <Spacer />

        <VStack alignment="leading" spacing={3}>
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold' }),
              foregroundStyle('#B7AEE0'),
              lineLimit(1),
            ]}
          >
            TODAY’S READING
          </Text>
          <Text
            modifiers={[
              font({ size: isSmall ? 11.5 : 12.5, weight: 'medium' }),
              foregroundStyle('#F5EFE6'),
              lineLimit(isSmall ? 4 : 6),
            ]}
          >
            {teaserLine}
          </Text>
        </VStack>
      </VStack>
    );
  },
  {
    signName: 'AstroDrop',
    streak: 0,
    moonSummary: '🌙 Today',
    teaserLine: 'Open AstroDrop once to load today’s personalized forecast.',
    deepLinkUrl: 'astrodrop://today?from=widget',
  }
);

export default DailyHoroscopeWidget;
