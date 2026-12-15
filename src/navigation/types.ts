import type { Quote } from '../data/prices';
import type { ChartPoint, GuideLevels } from '../components/charts/PriceAreaChart';
import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Prices: undefined;
  Season: undefined;
  News: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Detail: {
    commodityId: number;
    commodityName: string;
    marketName?: string;
  };
  LandscapeChart: {
    commodityId: number;
    commodityName: string;
    marketId: number;
    marketName?: string;
    unit?: string | null;
    items: ChartPoint[];
    lastRange?: GuideLevels;
  };
  CompareChart: {
    marketId: number | null;
    marketName?: string;
    quotes: Quote[];
  };
  AskAboutPrice: {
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
