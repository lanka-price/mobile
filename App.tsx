import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DefaultTheme,
  Theme,
} from '@react-navigation/native';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import RootNavigator from './src/navigation/RootNavigator';
import BootSplash from './src/components/BootSplash';
import { I18nProvider } from './src/i18n/I18nContext';
import { MarketProvider } from './src/data/MarketContext';
import { theme } from './src/theme/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: theme.colors.salmonPink,
    background: theme.colors.white,
    card: theme.colors.white,
    text: theme.colors.eerieBlack,
    border: theme.colors.border,
    notification: theme.colors.bittersweet,
  },
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  const [nativeHidden, setNativeHidden] = useState(false);
  const [bootDone, setBootDone] = useState(false);

  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    if (!fontsReady) return;
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => setNativeHidden(true));
  }, [fontsReady]);

  const finishBoot = useCallback(() => setBootDone(true), []);

  if (!fontsReady || !nativeHidden) {
    return <View style={styles.hold} />;
  }

  return (
    <SafeAreaProvider>
      <I18nProvider>
        <MarketProvider>
          <NavigationContainer theme={navTheme}>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
          {!bootDone ? <BootSplash onFinish={finishBoot} /> : null}
        </MarketProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  hold: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
});
