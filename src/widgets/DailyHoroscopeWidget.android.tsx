import { Button, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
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
    'widget';
    const signName = props?.signName || 'Daily Horoscope';
    const streak = props?.streak ?? 0;
    const teaserLine =
      props?.teaserLine || 'Tap to view today’s horoscope...';

    return (
      <Button
        modifiers={[fillMaxSize(), cornerRadius(20)]}
        colors={{ containerColor: '#09071A' }}
        onClick={() => {}}
      >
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
              style={{ fontSize: 13, fontWeight: '700' }}
            >
              {`${signName.toUpperCase()} · TODAY`}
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

          <Text
            color="#F5EFE6"
            maxLines={1}
            overflow="ellipsis"
            style={{ fontSize: 13, fontWeight: '500', lineHeight: 18 }}
          >
            {teaserLine}
          </Text>
        </Column>
      </Button>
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
