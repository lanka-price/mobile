import type { Quote } from '../data/prices';
import type { ChartPoint } from '../components/charts/PriceAreaChart';
import type { NavigatorScreenParams } from '@react-navigation/native';

import type { AgriNewsItem } from '../data/agriNews';

export type MainTabParamList = {
  Home: undefined;
  Prices: undefined;
  Learn: undefined;
  Season: undefined;
  News: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Detail: {
    commodityId: number;
    commodityName: string;
    marketName?: string;
    /** The price on the row that was tapped, shown at once while the history loads. */
    quote?: Quote;
  };
  LandscapeChart: {
    commodityId: number;
    commodityName: string;
    marketId: number;
    marketName?: string;
    unit?: string | null;
    windowDays: 30 | 90 | 365;
    items: ChartPoint[];
  };
  CompareChart: {
    marketId: number | null;
    marketName?: string;
    quotes: Quote[];
  };
  LessonDetail: { id: string; title: string };
  FieldCase: { id: string };
  NewsDetail: { item: AgriNewsItem };
  AskAboutPrice: {
    mode?: 'crop';
    commodityId?: number;
    commodityName?: string;
    marketId?: number;
    marketName?: string;
    price?: number;
    unit?: string;
    observedDate?: string;
  };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
