'widget';

import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyHoroscopeWidgetProps } from './DailyHoroscopeWidget.types';

const DailyHoroscopeWidget = createWidget<DailyHoroscopeWidgetProps>(
  'DailyHoroscopeWidget',
  (props, environment: WidgetEnvironment) => {
    const signName = props?.signName || 'Daily Horoscope';
    const streak = props?.streak ?? 0;
    const moonSummary = props?.moonSummary || '🌙 Cosmic Reading';
    const teaserLine =
      props?.teaserLine || 'Tap to reveal today’s reading & claim +1 Cosmic Token';
    const deepLinkUrl = props?.deepLinkUrl || 'dailyhoroscope://today?from=widget';
    const isSmall = environment.widgetFamily === 'systemSmall';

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
            ]}
          >
            {signName.toUpperCase()}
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
            font({ size: isSmall ? 11 : 12, weight: 'medium' }),
            foregroundStyle('#D9D0EC'),
          ]}
        >
          {moonSummary}
        </Text>

        <Text
          modifiers={[
            font({ size: isSmall ? 12 : 13, weight: 'medium' }),
            foregroundStyle('#F5EFE6'),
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
    moonSummary: '🌙 Cosmic Reading',
    teaserLine: 'Tap to reveal today’s reading & claim +1 Cosmic Token',
    deepLinkUrl: 'dailyhoroscope://today?from=widget',
  }
);

export default DailyHoroscopeWidget;
