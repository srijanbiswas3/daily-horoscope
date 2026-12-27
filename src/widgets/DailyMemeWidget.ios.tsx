import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  lineLimit,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyMemeWidgetProps } from './DailyMemeWidget.types';

const DailyMemeWidget = createWidget<DailyMemeWidgetProps>(
  'DailyMemeWidget',
  (props, _environment: WidgetEnvironment) => {
    'widget';
    const title = props?.title || 'Loading today’s astrology meme...';
    const signName = props?.signName || 'AstroDrop';
    const credit = props?.credit || 'Source: r/astrologymemes';
    const imageUri = props?.imageUri || '';
    const deepLinkUrl = props?.deepLinkUrl || 'astrodrop://today?from=meme_widget';

    return (
      <VStack
        alignment="leading"
        spacing={6}
        modifiers={[
          padding({ all: 4 }),
          containerBackground(
            {
              type: 'linearGradient',
              colors: ['#09071A', '#1B1142', '#2B1752'],
              startPoint: { x: 0, y: 0 },
              endPoint: { x: 1, y: 1 },
            },
            'widget'
          ),
          widgetURL(deepLinkUrl),
        ]}
      >
        <HStack alignment="center">
          <Text
            modifiers={[
              font({ size: 10.5, weight: 'bold' }),
              foregroundStyle('#E8C97A'),
              lineLimit(1),
            ]}
          >
            DAILY MEME
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'semibold' }),
              foregroundStyle('#E8DFFB'),
              padding({ horizontal: 7, vertical: 2 }),
              background('#2B1E58'),
              cornerRadius(999),
            ]}
          >
            {signName}
          </Text>
        </HStack>

        {imageUri ? (
          <Image uiImage={imageUri} modifiers={[cornerRadius(10)]} />
        ) : (
          <Spacer />
        )}

        <Text
          modifiers={[
            font({ size: 11.5, weight: 'semibold' }),
            foregroundStyle('#F5EFE6'),
            lineLimit(imageUri ? 1 : 3),
          ]}
        >
          {title}
        </Text>
        <Text
          modifiers={[
            font({ size: 9.5, weight: 'medium' }),
            foregroundStyle('#A69AC9'),
            lineLimit(1),
          ]}
        >
          {credit}
        </Text>
      </VStack>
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
