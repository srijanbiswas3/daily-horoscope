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
import type { BigThreeWidgetProps } from './BigThreeWidget.types';

const BigThreeWidget = createWidget<BigThreeWidgetProps>(
  'BigThreeWidget',
  (props, environment: WidgetEnvironment) => {
    'widget';
    const sunSign = props?.sunSign || 'Aries';
    const moonSign = props?.moonSign || '—';
    const risingSign = props?.risingSign || '—';
    const systemLabel = props?.systemLabel || 'Vedic';
    const deepLinkUrl = props?.deepLinkUrl || 'dailyhoroscope://today?from=big3_widget';
    const isAccessory = environment.widgetFamily === 'accessoryRectangular';

    if (isAccessory) {
      return (
        <VStack
          alignment="leading"
          spacing={2}
          modifiers={[widgetURL(deepLinkUrl)]}
        >
          <Text modifiers={[font({ size: 12, weight: 'bold' }), lineLimit(1)]}>
            {`☀️ ${sunSign} · 🌙 ${moonSign}`}
          </Text>
          <Text modifiers={[font({ size: 11.5, weight: 'medium' }), lineLimit(1)]}>
            {`↑ ${risingSign} Rising (${systemLabel})`}
          </Text>
        </VStack>
      );
    }

    return (
      <VStack
        alignment="leading"
        spacing={8}
        modifiers={[
          padding({ all: 4 }),
          containerBackground(
            {
              type: 'linearGradient',
              colors: ['#09071A', '#1B1142', '#2B1752'],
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
              font({ size: 10.5, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
              lineLimit(1),
            ]}
          >
            COSMIC BIG 3
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 10, weight: 'semibold' }),
              foregroundStyle('#B7AEE0'),
              padding({ horizontal: 7, vertical: 3 }),
              background('#241A4E'),
              cornerRadius(999),
            ]}
          >
            {systemLabel}
          </Text>
        </HStack>

        <Spacer />

        <VStack alignment="leading" spacing={4}>
          <Text
            modifiers={[
              font({ size: 12.5, weight: 'semibold' }),
              foregroundStyle('#F5EFE6'),
              lineLimit(1),
            ]}
          >
            {`☀️ Sun · ${sunSign}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 12.5, weight: 'semibold' }),
              foregroundStyle('#F5EFE6'),
              lineLimit(1),
            ]}
          >
            {`🌙 Moon · ${moonSign}`}
          </Text>
          <Text
            modifiers={[
              font({ size: 12.5, weight: 'semibold' }),
              foregroundStyle('#E8C97A'),
              lineLimit(1),
            ]}
          >
            {`↑ Rising · ${risingSign}`}
          </Text>
        </VStack>
      </VStack>
    );
  },
  {
    sunSign: 'Aries',
    moonSign: '—',
    risingSign: '—',
    systemLabel: 'Vedic',
    deepLinkUrl: 'dailyhoroscope://today?from=big3_widget',
  }
);

export default BigThreeWidget;
