import React, { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import type { MainTabParamList, RootStackParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import PricesScreen from '../screens/PricesScreen';
import SeasonScreen from '../screens/SeasonScreen';
import NewsScreen from '../screens/NewsScreen';
import DetailScreen from '../screens/DetailScreen';
import LandscapeChartScreen from '../components/charts/LandscapeChartScreen';
import CompareChartScreen from '../components/charts/CompareChartScreen';
import AskAboutPriceScreen from '../screens/AskAboutPriceScreen';
import { useI18n } from '../i18n/I18nContext';
import LanguageSelector from '../components/LanguageSelector';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { outline: IoniconName; filled: IoniconName; labelKey: string }> = {
  Home: { outline: 'home-outline', filled: 'home', labelKey: 'homeTab' },
  Prices: { outline: 'pricetags-outline', filled: 'pricetags', labelKey: 'pricesTab' },
  Season: { outline: 'leaf-outline', filled: 'leaf', labelKey: 'seasonTab' },
  News: { outline: 'newspaper-outline', filled: 'newspaper', labelKey: 'newsTab' },
};

function MainTabs() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const tabHeight = 64 + insets.bottom;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.salmonPink,
        tabBarInactiveTintColor: theme.colors.sonicSilver,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [styles.tabBar, { height: tabHeight, paddingBottom: Math.max(insets.bottom, 8) }],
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
      <Tab.Screen name="Season" component={SeasonScreen} />
      <Tab.Screen name="News" component={NewsScreen} />
    </Tab.Navigator>
  );
}

function AskAboutPriceHeaderTitle() {
  const { t } = useI18n();
  return <Text style={styles.headerTitle}>{t('askAboutPriceTitle', 'Ask about this price')}</Text>;
}

function StackNavigation() {
  const { t } = useI18n();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, orientation: 'portrait' }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="LandscapeChart" component={LandscapeChartScreen} options={{ orientation: 'landscape' }} />
      <Stack.Screen name="CompareChart" component={CompareChartScreen} options={{ orientation: 'landscape' }} />
      <Stack.Screen
        name="Detail"
        component={DetailScreen}
        options={({ route }) => ({
          headerShown: true,
          title: t(`crop_${route.params.commodityName.replace(/\s+/g, '')}`, route.params.commodityName),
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
  return <StackNavigation />;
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
    width: 36,
    height: 28,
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
