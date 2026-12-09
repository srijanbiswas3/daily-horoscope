import type { BigThreeWidgetProps } from './BigThreeWidget.types';

const BigThreeWidgetFallback = {
  reload(): void {},
  updateSnapshot(_props: BigThreeWidgetProps): void {},
};

export default BigThreeWidgetFallback;
