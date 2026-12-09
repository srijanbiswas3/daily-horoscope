import { Box, Button, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  padding,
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
        modifiers={[fillMaxSize(), cornerRadius(22)]}
        colors={{ containerColor: '#2E215E' }}
        onClick={() => {}}
      >
        <Box
          modifiers={[
            fillMaxSize(),
            background('#2E215E'),
            cornerRadius(22),
            paddingAll(2),
          ]}
        >
          <Column
            modifiers={[
              fillMaxSize(),
              background('#110C29'),
              cornerRadius(20),
              paddingAll(14),
            ]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Box
                modifiers={[
                  background('#241A4E'),
                  cornerRadius(999),
                  padding(10, 4, 10, 4),
                ]}
              >
                <Text
                  color="#E8C97A"
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6 }}
                >
                  {`✦ ${signName.toUpperCase()}`}
                </Text>
              </Box>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#1F1642'),
                  cornerRadius(999),
                  padding(9, 4, 9, 4),
                ]}
              >
                <Text
                  color="#F5EFE6"
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '700' }}
                >
                  {`🔥 ${streak}d`}
                </Text>
              </Box>
            </Row>

            <Column modifiers={[fillMaxWidth()]}>
              <Text
                color="#B7AEE0"
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.8 }}
              >
                TODAY’S READING
              </Text>
              <Text
                color="#F5EFE6"
                maxLines={2}
                overflow="ellipsis"
                style={{ fontSize: 13, fontWeight: '500', lineHeight: 18 }}
              >
                {teaserLine}
              </Text>
            </Column>
          </Column>
        </Box>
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
