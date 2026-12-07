import type { MoonPhaseWidgetProps } from './MoonPhaseWidget.types';

const MoonPhaseWidgetFallback = {
  reload(): void {},
  updateSnapshot(_props: MoonPhaseWidgetProps): void {},
};

export default MoonPhaseWidgetFallback;
