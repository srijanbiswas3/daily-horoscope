import {
  Box,
  Button,
  Column,
  Image,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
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
    const signName = props?.signName || 'Your Sky';

    return (
      <Button
        modifiers={[fillMaxSize(), cornerRadius(22)]}
        colors={{ containerColor: '#00000000' }}
        onClick={() => {}}
      >
        <Box modifiers={[fillMaxSize(), cornerRadius(22)]}>
          <Image
            source={{ uri: 'widget_bg_moon' }}
            contentScale="fillBounds"
            modifiers={[fillMaxSize(), cornerRadius(22)]}
          />
          <Column
            modifiers={[fillMaxSize(), paddingAll(14)]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Text style={{ fontSize: 22 }}>{moonEmoji}</Text>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#26326E'),
                  cornerRadius(999),
                  padding(9, 4, 9, 4),
                ]}
              >
                <Text
                  color="#F4D37C"
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '700' }}
                >
                  {`🔥 ${streak}d`}
                </Text>
              </Box>
            </Row>

            <Column modifiers={[fillMaxWidth()]}>
              <Text
                color="#B8C4F2"
                maxLines={1}
                style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.7 }}
              >
                {`LUNAR PHASE · ${signName.toUpperCase()}`}
              </Text>
              <Text
                color="#F8F3EC"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 14, fontWeight: '700' }}
              >
                {moonName}
              </Text>
              <Text
                color="#F4D37C"
                maxLines={1}
                style={{ fontSize: 11.5, fontWeight: '600' }}
              >
                {`${illuminationPct}% illuminated`}
              </Text>
              <LinearProgressIndicator
                progress={Math.max(0.04, Math.min(1, illuminationPct / 100))}
                color="#F4D37C"
                trackColor="#262E5E"
                modifiers={[fillMaxWidth(), padding(0, 6, 0, 0)]}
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
    deepLinkUrl: 'dailyhoroscope://explore?from=moon_widget',
  }
);

export default MoonPhaseWidget;
