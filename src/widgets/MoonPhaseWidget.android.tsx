import { Box, Button, Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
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
import type { MoonPhaseWidgetProps } from './MoonPhaseWidget.types';

const MoonPhaseWidget = createWidget<MoonPhaseWidgetProps>(
  'MoonPhaseWidget',
  (props) => {
    'widget';
    const moonEmoji = props?.moonEmoji || '🌙';
    const moonName = props?.moonName || 'Lunar Phase';
    const illuminationPct = props?.illuminationPct ?? 50;
    const streak = props?.streak ?? 0;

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
              background('#130E30'),
              cornerRadius(20),
              paddingAll(14),
            ]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Text style={{ fontSize: 22 }}>{moonEmoji}</Text>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#241A4E'),
                  cornerRadius(999),
                  padding(9, 4, 9, 4),
                ]}
              >
                <Text
                  color="#E8C97A"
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
                style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.7 }}
              >
                LUNAR PHASE
              </Text>
              <Text
                color="#F5EFE6"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 14, fontWeight: '700' }}
              >
                {moonName}
              </Text>
              <Text
                color="#E8C97A"
                maxLines={1}
                style={{ fontSize: 11.5, fontWeight: '600' }}
              >
                {`${illuminationPct}% illuminated`}
              </Text>
              <LinearProgressIndicator
                progress={Math.max(0.03, Math.min(1, illuminationPct / 100))}
                color="#E8C97A"
                trackColor="#261D4F"
                modifiers={[fillMaxWidth(), padding(0, 5, 0, 0)]}
              />
            </Column>
          </Column>
        </Box>
      </Button>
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
