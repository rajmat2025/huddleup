import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_IDENTIFIER = 'com.nuancedor.huddleup';

/**
 * `scheme` is the bare scheme name; Expo builds `huddleup://` from it. Expo Go
 * cannot claim a custom scheme, so during Expo Go development links arrive as
 * `exp://<host>/--/<path>` instead. Universal and app links require a development
 * build plus the association files served from huddleup.nuancedor.com.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'HuddleUp',
  slug: 'huddleup',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'huddleup',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: APP_IDENTIFIER,
    supportsTablet: false,
  },
  android: {
    package: APP_IDENTIFIER,
    adaptiveIcon: {
      backgroundColor: '#CCFBF1',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    '@react-native-community/datetimepicker',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#14B8A6',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
