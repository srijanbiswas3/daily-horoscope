import type { DailyHoroscopeWidgetProps } from './DailyHoroscopeWidget.types';

const DailyHoroscopeWidgetFallback = {
  reload(): void {},
  updateSnapshot(_props: DailyHoroscopeWidgetProps): void {},
};

export default DailyHoroscopeWidgetFallback;
