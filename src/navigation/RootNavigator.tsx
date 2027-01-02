import React, { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../theme/theme';
import type { MainTabParamList, RootStackParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import PricesScreen from '../screens/PricesScreen';
import SeasonScreen from '../screens/SeasonScreen';
import NewsScreen from '../screens/NewsScreen';
import LearnScreen from '../screens/LearnScreen';
import FieldCaseScreen from '../screens/FieldCaseScreen';
import LessonDetailScreen from '../screens/LessonDetailScreen';
import NewsDetailScreen from '../screens/NewsDetailScreen';
import DetailScreen from '../screens/DetailScreen';
import LandscapeChartScreen from '../components/charts/LandscapeChartScreen';
import CompareChartScreen from '../components/charts/CompareChartScreen';
import AskAboutPriceScreen from '../screens/AskAboutPriceScreen';
import { useI18n } from '../i18n/I18nContext';
import LanguageSelector from '../components/LanguageSelector';
import { flags } from '../config/flags';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { outline: IconName; filled: IconName; labelKey: string }> = {
  Home: { outline: 'storefront-outline', filled: 'storefront', labelKey: 'homeTab' },
  Prices: { outline: 'basket-outline', filled: 'basket', labelKey: 'pricesTab' },
  Learn: { outline: 'sprout-outline', filled: 'sprout', labelKey: 'learnTab' },
  Season: { outline: 'calendar-month-outline', filled: 'calendar-month', labelKey: 'seasonTab' },
  News: { outline: 'newspaper-variant-outline', filled: 'newspaper-variant', labelKey: 'newsTab' },
};

function MainTabs() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const tabHeight = 72 + insets.bottom;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'fade',
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.sonicSilver,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [styles.tabBar, { height: tabHeight, paddingBottom: Math.max(insets.bottom, 8) }],
        tabBarHideOnKeyboard: true,
        tabBarLabel: t(route.name === 'News' && flags.news ? 'agriNewsTab' : TAB_ICONS[route.name].labelKey),
        tabBarIcon: ({ focused, color }) => {
          const icons = TAB_ICONS[route.name];
          return <MaterialCommunityIcons name={focused ? icons.filled : icons.outline} size={28} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Prices" component={PricesScreen} />
      <Tab.Screen name="Learn" component={LearnScreen} />
      <Tab.Screen name="Season" component={SeasonScreen} />
      <Tab.Screen name="News" component={NewsScreen} />
    </Tab.Navigator>
  );
}

function StackNavigation() {
  const { t } = useI18n();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, orientation: 'portrait', animation: 'slide_from_right' }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="LandscapeChart" component={LandscapeChartScreen} options={{ orientation: 'landscape' }} />
      <Stack.Screen
        name="CompareChart"
        component={CompareChartScreen}
        options={{
          headerShown: true,
          title: t('comparePrices'),
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
          headerTitleStyle: styles.headerTitle,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="Detail"
        component={DetailScreen}
        options={({ route }) => ({
          headerShown: true,
          title: t(`crop_${route.params.commodityName.replace(/\s+/g, '')}`, route.params.commodityName),
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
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
        name="FieldCase"
        component={FieldCaseScreen}
        options={{
          headerShown: true,
          title: t('learnTitle'),
          headerTitleStyle: styles.headerTitle,
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="LessonDetail"
        component={LessonDetailScreen}
        options={({ route }) => ({
          headerShown: true,
          title: route.params.title,
          headerTitleStyle: styles.headerTitle,
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        })}
      />
      <Stack.Screen
        name="NewsDetail"
        component={NewsDetailScreen}
        options={{
          headerShown: true,
          title: t('agriNewsTitle'),
          headerTitleStyle: styles.headerTitle,
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen
        name="AskAboutPrice"
        component={AskAboutPriceScreen}
        options={({ route }) => ({
          headerShown: true,
          title: t(route.params.mode === 'crop' ? 'homeCropHelp' : 'askAboutPriceTitle'),
          headerTitleStyle: styles.headerTitle,
          headerStyle: styles.header,
          headerTintColor: theme.colors.paper,
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        })}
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
    lineHeight: 22,
    marginTop: 2,
  },
  tabBar: {
    backgroundColor: theme.colors.paper,
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    paddingTop: theme.spacing.xs,
  },
  header: {
    backgroundColor: theme.colors.forest,
  },
  headerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: theme.colors.paper,
  },
  headerRightContainer: {
    marginRight: theme.spacing.xs,
  },
});
