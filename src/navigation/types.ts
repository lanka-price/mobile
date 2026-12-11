import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Prices: undefined;
  Forecast: undefined;
  News: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Detail: {
    commodityId: number;
    commodityName: string;
    marketName?: string;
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
