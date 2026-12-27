import { Box, Button, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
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
    const signName = props?.signName || 'AstroDrop';
    const streak = props?.streak ?? 0;
    const dateLabel = props?.moonSummary || 'Today';
    const teaserLine =
      props?.teaserLine ||
      'Open AstroDrop once to load today’s personalized forecast.';
    const cautionLine = (props?.cautionLine || '').trim();

    return (
      <Button
        modifiers={[fillMaxSize(), cornerRadius(22)]}
        colors={{ containerColor: '#00000000' }}
        onClick={() => {}}
      >
        <Box modifiers={[fillMaxSize(), cornerRadius(22)]}>
          <Image
            source={{ uri: 'widget_bg_horoscope' }}
            contentScale="fillBounds"
            modifiers={[fillMaxSize(), cornerRadius(22)]}
          />
          <Column
            modifiers={[fillMaxSize(), paddingAll(14)]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Box
                modifiers={[
                  background('#362375'),
                  cornerRadius(999),
                  padding(10, 4, 10, 4),
                ]}
              >
                <Text
                  color="#F4D37C"
                  maxLines={1}
                  style={{ fontSize: 11, fontWeight: '700', letterSpacing: 0.6 }}
                >
                  {`✦ ${signName.toUpperCase()}`}
                </Text>
              </Box>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#261A54'),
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

            <Column modifiers={[fillMaxWidth(), weight(1), padding(0, 6, 0, 4)]} verticalArrangement="center">
              <Row modifiers={[fillMaxWidth(), padding(0, 0, 0, 3)]} verticalAlignment="center">
                <Text
                  color="#C8BDF2"
                  maxLines={1}
                  style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.8 }}
                >
                  ✨ TODAY’S READING
                </Text>
                <Spacer modifiers={[weight(1)]} />
                <Text
                  color="#E8C97A"
                  maxLines={1}
                  style={{ fontSize: 10, fontWeight: '600' }}
                >
                  {dateLabel}
                </Text>
              </Row>
              <Text
                color="#F8F3EC"
                maxLines={cautionLine ? 4 : 6}
                overflow="ellipsis"
                style={{ fontSize: 12, fontWeight: '500', lineHeight: 16 }}
              >
                {teaserLine}
              </Text>
            </Column>

            {cautionLine ? (
              <Box
                modifiers={[
                  fillMaxWidth(),
                  background('#3B2A0C'),
                  cornerRadius(10),
                  padding(8, 5, 8, 5),
                ]}
              >
                <Text
                  color="#FDE68A"
                  maxLines={2}
                  overflow="ellipsis"
                  style={{ fontSize: 10.5, fontWeight: '600', lineHeight: 13.5 }}
                >
                  {`⚠️ ${cautionLine}`}
                </Text>
              </Box>
            ) : (
              <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
                <Text
                  color="#A699D9"
                  maxLines={1}
                  style={{ fontSize: 9.5, fontWeight: '600' }}
                >
                  ✦ AstroDrop · Daily Reading
                </Text>
              </Row>
            )}
          </Column>
        </Box>
      </Button>
    );
  },
  {
    signName: 'AstroDrop',
    streak: 0,
    moonSummary: 'Today',
    teaserLine: 'Open AstroDrop once to load today’s personalized forecast.',
    cautionLine: '',
    deepLinkUrl: 'astrodrop://today?from=widget',
  }
);

export default DailyHoroscopeWidget;
