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
            <Text style={{ fontSize: 18 }}>{moonEmoji}</Text>
            <Spacer modifiers={[weight(1)]} />
            <Text
              color="#E8C97A"
              maxLines={1}
              style={{ fontSize: 12, fontWeight: '700' }}
            >
              {`🔥 ${streak}d`}
            </Text>
          </Row>

          <Column modifiers={[fillMaxWidth()]}>
            <Text
              color="#F5EFE6"
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: 13, fontWeight: '700' }}
            >
              {moonName}
            </Text>
            <Text
              color="#D9D0EC"
              maxLines={1}
              style={{ fontSize: 12, fontWeight: '500' }}
            >
              {`${illuminationPct}% illuminated`}
            </Text>
          </Column>
        </Column>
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
