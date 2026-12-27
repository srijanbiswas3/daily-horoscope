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
import type { DailyMemeWidgetProps } from './DailyMemeWidget.types';

const DailyMemeWidget = createWidget<DailyMemeWidgetProps>(
  'DailyMemeWidget',
  (props) => {
    'widget';
    const title = props?.title || 'Loading today’s astrology meme...';
    const signName = props?.signName || 'AstroDrop';
    const credit = props?.credit || 'Source: r/astrologymemes';
    const imageUri = props?.imageUri || '';

    return (
      <Button
        modifiers={[fillMaxSize(), cornerRadius(22)]}
        colors={{ containerColor: '#00000000' }}
        onClick={() => {}}
      >
        <Box
          modifiers={[
            fillMaxSize(),
            background('#0F0A24'),
            cornerRadius(22),
          ]}
        >
          <Column
            modifiers={[fillMaxSize(), paddingAll(12)]}
            verticalArrangement="spaceBetween"
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              <Text
                color="#F4D37C"
                maxLines={1}
                style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 0.7 }}
              >
                ✦ DAILY MEME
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
                  color="#E8DFFB"
                  maxLines={1}
                  style={{ fontSize: 9.5, fontWeight: '600' }}
                >
                  {signName}
                </Text>
              </Box>
            </Row>

            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                contentScale="fit"
                contentDescription={title}
                modifiers={[
                  fillMaxWidth(),
                  weight(1),
                  padding(0, 6, 0, 6),
                  cornerRadius(12),
                ]}
              />
            ) : (
              <Column
                modifiers={[fillMaxWidth(), weight(1), padding(0, 8, 0, 8)]}
                verticalArrangement="center"
              >
                <Text
                  color="#F8F3EC"
                  maxLines={3}
                  overflow="ellipsis"
                  style={{ fontSize: 13, fontWeight: '600' }}
                >
                  {title}
                </Text>
              </Column>
            )}

            <Column modifiers={[fillMaxWidth()]}>
              {imageUri ? (
                <Text
                  color="#F8F3EC"
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ fontSize: 11, fontWeight: '600' }}
                >
                  {title}
                </Text>
              ) : null}
              <Text
                color="#A69AC9"
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 9.5, fontWeight: '500' }}
              >
                {credit}
              </Text>
            </Column>
          </Column>
        </Box>
      </Button>
    );
  },
  {
    title: 'Loading today’s astrology meme...',
    signName: 'AstroDrop',
    credit: 'Source: r/astrologymemes',
    imageUri: '',
    deepLinkUrl: 'astrodrop://today?from=meme_widget',
  }
);

export default DailyMemeWidget;
