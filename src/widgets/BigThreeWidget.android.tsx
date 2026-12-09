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
              <Text
                color="#E8C97A"
                maxLines={1}
                style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 0.7 }}
              >
                COSMIC BIG 3
              </Text>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  background('#241A4E'),
                  cornerRadius(999),
                  padding(8, 3, 8, 3),
                ]}
              >
                <Text
                  color="#B7AEE0"
                  maxLines={1}
                  style={{ fontSize: 10, fontWeight: '600' }}
                >
                  {systemLabel}
                </Text>
              </Box>
            </Row>

            <Column modifiers={[fillMaxWidth()]}>
              <Text
                color="#F5EFE6"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }}
              >
                {`☀️ Sun · ${sunSign}`}
              </Text>
              <Text
                color="#F5EFE6"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }}
              >
                {`🌙 Moon · ${moonSign}`}
              </Text>
              <Text
                color="#E8C97A"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }}
              >
                {`↑ Rising · ${risingSign}`}
              </Text>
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
