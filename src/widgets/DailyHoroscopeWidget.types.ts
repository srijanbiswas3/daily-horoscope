export interface DailyHoroscopeWidgetProps {
  signName: string;
  streak: number;
  moonSummary: string;
  teaserLine: string;
  cautionLine?: string;
  deepLinkUrl: string;
}

export const DEFAULT_WIDGET_PROPS: DailyHoroscopeWidgetProps = {
  signName: 'AstroDrop',
  streak: 0,
  moonSummary: 'Today',
  teaserLine: 'Open AstroDrop once to load today’s personalized forecast.',
  cautionLine: '',
  deepLinkUrl: 'astrodrop://today?from=widget',
};
