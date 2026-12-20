const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const WIDGET_PROVIDERS = [
  {
    fileName: 'DailyHoroscopeWidgetProvider.kt',
    widgetName: 'DailyHoroscopeWidget',
    deepLinkUrl: 'astrodrop://today?from=widget',
  },
  {
    fileName: 'MoonPhaseWidgetProvider.kt',
    widgetName: 'MoonPhaseWidget',
    deepLinkUrl: 'astrodrop://explore?from=moon_widget',
  },
  {
    fileName: 'BigThreeWidgetProvider.kt',
    widgetName: 'BigThreeWidget',
    deepLinkUrl: 'astrodrop://chart?from=big3_widget',
  },
];

const WIDGET_INFO_XMLS = [
  'daily_horoscope_widget_info.xml',
  'moon_phase_widget_info.xml',
  'big_three_widget_info.xml',
];

const WIDGET_GRADIENT_DRAWABLES = {
  'widget_bg_horoscope.xml': `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient
    android:type="linear"
    android:angle="315"
    android:startColor="#2F1C6A"
    android:centerColor="#17103B"
    android:endColor="#09071A" />
  <corners android:radius="22dp" />
  <stroke android:width="1.5dp" android:color="#6D52B5" />
</shape>
`,
  'widget_bg_moon.xml': `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient
    android:type="linear"
    android:angle="315"
    android:startColor="#1E2B68"
    android:centerColor="#11153B"
    android:endColor="#08071A" />
  <corners android:radius="22dp" />
  <stroke android:width="1.5dp" android:color="#5368B8" />
</shape>
`,
  'widget_bg_big3.xml': `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient
    android:type="linear"
    android:angle="315"
    android:startColor="#3A1E6B"
    android:centerColor="#1C103E"
    android:endColor="#0A071B" />
  <corners android:radius="22dp" />
  <stroke android:width="1.5dp" android:color="#825EC2" />
</shape>
`,
};

function buildProviderSource(packageName, widgetName, deepLinkUrl) {
  const className = `${widgetName}Provider`;
  return `package ${packageName}

import android.content.Context
import android.content.Intent
import android.net.Uri
import expo.modules.widgets.ExpoWidgetsAppWidgetProvider

class ${className} : ExpoWidgetsAppWidgetProvider("${widgetName}") {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == "expo.modules.widgets.ACTION_WIDGET_INTERACTION") {
      val deepLinkIntent = Intent(Intent.ACTION_VIEW, Uri.parse("${deepLinkUrl}")).apply {
        setPackage(context.packageName)
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_CLEAR_TOP or
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        )
      }
      val resolved = deepLinkIntent.resolveActivity(context.packageManager)
      if (resolved != null) {
        context.startActivity(deepLinkIntent)
      } else {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        if (launchIntent != null) {
          context.startActivity(launchIntent)
        }
      }
      return
    }
    super.onReceive(context, intent)
  }
}
`;
}

function withCosmicWidgetsAndroid(config) {
  config = withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    if (!contents.includes('buildStagingDirectory file("C:/Temp/dh-cxx")')) {
      contents = contents.replace(
        /(namespace\s+['"]com\.(?:orbitworks\.astrodrop|dailyhoroscope\.app)['"])/,
        `$1
    if (System.properties['os.name'].toLowerCase().contains('windows')) {
        externalNativeBuild {
            cmake {
                buildStagingDirectory file("C:/Temp/dh-cxx")
            }
        }
    }`
      );
    }

    if (!contents.includes('generateAutolinkingNewArchitectureFiles')) {
      contents += `
if (System.properties['os.name'].toLowerCase().contains('windows')) {
    tasks.configureEach { task ->
        if (task.name == 'generateAutolinkingNewArchitectureFiles') {
            task.doLast {
                def cmakeFile = file("\${buildDir}/generated/autolinking/src/main/jni/Android-autolinking.cmake")
                if (cmakeFile.exists()) {
                    def updated = cmakeFile.text
                        .replace('safeareacontext_autolinked_build', 'C:/b/sac')
                        .replace('RNDateTimePickerCGen_autolinked_build', 'C:/b/dtp')
                        .replace('rnasyncstorage_autolinked_build', 'C:/b/rnas')
                        .replace('rnsvg_autolinked_build', 'C:/b/svg')
                    cmakeFile.write(updated, 'UTF-8')
                }
            }
        }
    }
}
`;
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });

  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.platformProjectRoot;
      const androidPackage = modConfig.android?.package || 'com.orbitworks.astrodrop';
      const javaDir = path.join(projectRoot, 'app', 'src', 'main', 'java', ...androidPackage.split('.'));

      for (const { fileName, widgetName, deepLinkUrl } of WIDGET_PROVIDERS) {
        const providerPath = path.join(javaDir, fileName);
        if (fs.existsSync(providerPath)) {
          fs.writeFileSync(
            providerPath,
            buildProviderSource(androidPackage, widgetName, deepLinkUrl),
            'utf8'
          );
        }
      }

      const xmlDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'xml');
      for (const xmlFile of WIDGET_INFO_XMLS) {
        const xmlPath = path.join(xmlDir, xmlFile);
        if (fs.existsSync(xmlPath)) {
          const xml = fs.readFileSync(xmlPath, 'utf8');
          const updatedXml = xml.replace(
            /android:updatePeriodMillis="[^"]*"/,
            'android:updatePeriodMillis="86400000"'
          );
          if (updatedXml !== xml) {
            fs.writeFileSync(xmlPath, updatedXml, 'utf8');
          }
        }
      }

      const drawableDir = path.join(projectRoot, 'app', 'src', 'main', 'res', 'drawable');
      if (!fs.existsSync(drawableDir)) {
        fs.mkdirSync(drawableDir, { recursive: true });
      }
      for (const [fileName, xmlContent] of Object.entries(WIDGET_GRADIENT_DRAWABLES)) {
        fs.writeFileSync(path.join(drawableDir, fileName), xmlContent, 'utf8');
      }

      return modConfig;
    },
  ]);

  return config;
}

module.exports = withCosmicWidgetsAndroid;
