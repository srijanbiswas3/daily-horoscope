export interface DailyHoroscopeWidgetProps {
  signName: string;
  streak: number;
  moonSummary: string;
  teaserLine: string;
  deepLinkUrl: string;
}

export const DEFAULT_WIDGET_PROPS: DailyHoroscopeWidgetProps = {
  signName: 'Daily Horoscope',
  streak: 0,
  moonSummary: '🌙 Cosmic Reading',
  teaserLine: 'Tap to reveal today’s reading & claim +1 Cosmic Token',
  deepLinkUrl: 'dailyhoroscope://today?from=widget',
};
