const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const VALUES_STYLES_XML = `<resources xmlns:tools="http://schemas.android.com/tools">
  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
    <item name="android:windowBackground">@color/splashscreen_background</item>
    <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="Theme.SplashScreen">
    <item name="windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>
    <item name="windowSplashScreenIconBackgroundColor">@color/splashscreen_background</item>
    <item name="android:windowBackground">@color/splashscreen_background</item>
    <item name="postSplashScreenTheme">@style/AppTheme</item>
    <item name="android:windowSplashScreenBehavior">icon_preferred</item>
  </style>
</resources>
`;

const VALUES_V31_STYLES_XML = `<resources>
  <style name="Theme.App.SplashScreen" parent="Theme.SplashScreen">
    <item name="windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>
    <item name="windowSplashScreenIconBackgroundColor">@color/splashscreen_background</item>
    <item name="android:windowBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenBackground">@color/splashscreen_background</item>
    <item name="android:windowSplashScreenIconBackgroundColor">@color/splashscreen_background</item>
    <item name="postSplashScreenTheme">@style/AppTheme</item>
    <item name="android:windowSplashScreenBehavior">icon_preferred</item>
  </style>
</resources>
`;

const VALUES_NIGHT_COLORS_XML = `<resources>
  <color name="splashscreen_background">#09071A</color>
  <color name="iconBackground">#09071A</color>
</resources>
`;

/**
 * Ensures Android prebuild and EAS builds lock the native splash screen and
 * window backdrop to #09071A across Day/Night themes and Android 12+ (API 31+).
 */
function withCosmicSplashAndroid(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const resDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const targets = [
        [path.join(resDir, 'values', 'styles.xml'), VALUES_STYLES_XML],
        [path.join(resDir, 'values-v31', 'styles.xml'), VALUES_V31_STYLES_XML],
        [path.join(resDir, 'values-night', 'colors.xml'), VALUES_NIGHT_COLORS_XML],
      ];
      for (const [filePath, contents] of targets) {
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, contents, 'utf8');
      }
      return modConfig;
    },
  ]);
}

module.exports = withCosmicSplashAndroid;
