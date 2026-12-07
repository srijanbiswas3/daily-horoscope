'widget';

import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  paddingAll,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { DailyHoroscopeWidgetProps } from './DailyHoroscopeWidget.types';

const DailyHoroscopeWidget = createWidget<DailyHoroscopeWidgetProps>(
  'DailyHoroscopeWidget',
  (props) => {
    const signName = props?.signName || 'Daily Horoscope';
    const streak = props?.streak ?? 0;
    const moonSummary = props?.moonSummary || '🌙 Cosmic Reading';
    const teaserLine =
      props?.teaserLine || 'Tap to reveal today’s reading & claim +1 Cosmic Token';

    return (
      <Column
        modifiers={[
          fillMaxSize(),
          cornerRadius(20),
          background('#09071A'),
          paddingAll(14),
        ]}
        verticalArrangement="spaceBetween"
      >
        <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
          <Text
            color="#E8C97A"
            maxLines={1}
            style={{ fontSize: 12, fontWeight: '700' }}
          >
            {signName.toUpperCase()}
          </Text>
          <Spacer modifiers={[weight(1)]} />
          <Text
            color="#F5EFE6"
            maxLines={1}
            style={{ fontSize: 12, fontWeight: '600' }}
          >
            {`🔥 ${streak}d`}
          </Text>
        </Row>

        <Column modifiers={[fillMaxWidth()]}>
          <Text
            color="#D9D0EC"
            maxLines={1}
            style={{ fontSize: 12, fontWeight: '600' }}
          >
            {moonSummary}
          </Text>
          <Text
            color="#F5EFE6"
            maxLines={3}
            style={{ fontSize: 13, fontWeight: '500', lineHeight: 17 }}
          >
            {teaserLine}
          </Text>
        </Column>
      </Column>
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
