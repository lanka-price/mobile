import React, { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import type { MainTabParamList, RootStackParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import PricesScreen from '../screens/PricesScreen';
import ForecastScreen from '../screens/ForecastScreen';
import NewsScreen from '../screens/NewsScreen';
import DetailScreen from '../screens/DetailScreen';
import AskAboutPriceScreen from '../screens/AskAboutPriceScreen';
import { I18nProvider, useI18n } from '../i18n/I18nContext';
import LanguageSelector from '../components/LanguageSelector';
import { MarketProvider } from '../data/MarketContext';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { outline: IoniconName; filled: IoniconName; labelKey: string }> = {
  Home: { outline: 'home-outline', filled: 'home', labelKey: 'homeTab' },
  Prices: { outline: 'pricetags-outline', filled: 'pricetags', labelKey: 'pricesTab' },
  Forecast: { outline: 'leaf-outline', filled: 'leaf', labelKey: 'forecastTab' },
  News: { outline: 'newspaper-outline', filled: 'newspaper', labelKey: 'newsTab' },
};

function MainTabs() {
  const { t } = useI18n();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.salmonPink,
        tabBarInactiveTintColor: theme.colors.sonicSilver,
        tabBarLabelStyle: styles.tabLabel,
        // No manual `height` -- @react-navigation/bottom-tabs already sizes
        // itself around real content height plus the device's own bottom
        // safe-area inset. The previous fixed `60 + insets.bottom` budget
        // left too little room for a 22px icon + label under larger
        // accessibility font scales, which visually clipped them. Letting
        // the library measure it is both simpler and correct.
        tabBarStyle: styles.tabBar,
        tabBarHideOnKeyboard: true,
        tabBarLabel: t(TAB_ICONS[route.name].labelKey),
        tabBarIcon: ({ focused, color }) => {
          const icons = TAB_ICONS[route.name];
          return (
            <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
              <Ionicons name={focused ? icons.filled : icons.outline} size={22} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Prices" component={PricesScreen} />
      <Tab.Screen name="Forecast" component={ForecastScreen} />
      <Tab.Screen name="News" component={NewsScreen} />
    </Tab.Navigator>
  );
}

function AskAboutPriceHeaderTitle() {
  const { t } = useI18n();
  return <Text style={styles.headerTitle}>{t('askAboutPriceTitle', 'Ask about this price')}</Text>;
}

function StackNavigation() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen
        name="Detail"
        component={DetailScreen}
        options={({ route }) => ({
          headerShown: true,
          title: route.params.commodityName,
          headerStyle: styles.header,
          headerTintColor: theme.colors.eerieBlack,
          headerTitleStyle: styles.headerTitle,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerRight: () => (
            <View style={styles.headerRightContainer}>
              <LanguageSelector />
            </View>
          ),
        })}
      />
      <Stack.Screen
        name="AskAboutPrice"
        component={AskAboutPriceScreen}
        options={{
          headerShown: true,
          headerTitle: () => <AskAboutPriceHeaderTitle />,
          headerStyle: styles.header,
          headerTintColor: theme.colors.eerieBlack,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <I18nProvider>
      <MarketProvider>
        <StackNavigation />
      </MarketProvider>
    </I18nProvider>
  );
}

const styles = StyleSheet.create({
  tabLabel: {
    fontFamily: theme.fontFamily.semibold,
    fontSize: theme.fontSize.xs,
    marginTop: 2,
  },
  tabBar: {
    backgroundColor: theme.colors.white,
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    paddingTop: theme.spacing.xs,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.lg,
  },
  iconBoxActive: {
    // A light, on-palette wash of the accent -- salmonPink itself is
    // reserved for the icon/text tint, never used as a large fill.
    backgroundColor: 'rgba(31, 122, 77, 0.16)',
  },
  header: {
    backgroundColor: theme.colors.white,
  },
  headerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.eerieBlack,
  },
  headerRightContainer: {
    marginRight: theme.spacing.xs,
  },
});
