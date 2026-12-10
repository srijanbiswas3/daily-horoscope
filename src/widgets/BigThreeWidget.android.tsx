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
import type { BigThreeWidgetProps } from './BigThreeWidget.types';

const BigThreeWidget = createWidget<BigThreeWidgetProps>(
  'BigThreeWidget',
  (props) => {
    'widget';
    const sunSign = props?.sunSign || 'Aries';
    const moonSign = props?.moonSign || '—';
    const risingSign = props?.risingSign || '—';
    const systemLabel = props?.systemLabel || 'Vedic';

    return (
      <Button
        modifiers={[fillMaxSize(), cornerRadius(22)]}
        colors={{ containerColor: '#00000000' }}
        onClick={() => {}}
      >
        <Box modifiers={[fillMaxSize(), cornerRadius(22)]}>
          <Image
            source={{ uri: 'widget_bg_big3' }}
            contentScale="fillBounds"
            modifiers={[fillMaxSize(), cornerRadius(22)]}
          />
          <Column
            modifiers={[fillMaxSize(), paddingAll(14)]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Text
                color="#F4D37C"
                maxLines={1}
                style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 0.7 }}
              >
                ✦ COSMIC BIG 3
              </Text>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#3B226E'),
                  cornerRadius(999),
                  padding(8, 3, 8, 3),
                ]}
              >
                <Text
                  color="#D5C8FA"
                  maxLines={1}
                  style={{ fontSize: 10, fontWeight: '600' }}
                >
                  {systemLabel}
                </Text>
              </Box>
            </Row>

            <Column modifiers={[fillMaxWidth()]}>
              <Row modifiers={[fillMaxWidth(), padding(0, 1, 0, 1)]} verticalAlignment="center">
                <Text
                  color="#C8BDF2"
                  maxLines={1}
                  style={{ fontSize: 11.5, fontWeight: '600' }}
                >
                  ☀️ Sun
                </Text>
                <Spacer modifiers={[weight(1)]} />
                <Text
                  color="#F8F3EC"
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ fontSize: 12.5, fontWeight: '700' }}
                >
                  {sunSign}
                </Text>
              </Row>
              <Row modifiers={[fillMaxWidth(), padding(0, 1, 0, 1)]} verticalAlignment="center">
                <Text
                  color="#C8BDF2"
                  maxLines={1}
                  style={{ fontSize: 11.5, fontWeight: '600' }}
                >
                  🌙 Moon
                </Text>
                <Spacer modifiers={[weight(1)]} />
                <Text
                  color="#F8F3EC"
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ fontSize: 12.5, fontWeight: '700' }}
                >
                  {moonSign}
                </Text>
              </Row>
              <Row modifiers={[fillMaxWidth(), padding(0, 1, 0, 1)]} verticalAlignment="center">
                <Text
                  color="#C8BDF2"
                  maxLines={1}
                  style={{ fontSize: 11.5, fontWeight: '600' }}
                >
                  ↑ Rising
                </Text>
                <Spacer modifiers={[weight(1)]} />
                <Text
                  color="#F4D37C"
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ fontSize: 12.5, fontWeight: '700' }}
                >
                  {risingSign}
                </Text>
              </Row>
            </Column>
          </Column>
        </Box>
      </Button>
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
