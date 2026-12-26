import type { DailyMemeWidgetProps } from './DailyMemeWidget.types';

const DailyMemeWidgetFallback = {
  reload(): void {},
  updateSnapshot(_props: DailyMemeWidgetProps): void {},
};

export default DailyMemeWidgetFallback;
