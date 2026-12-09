const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const WIDGET_PROVIDERS = [
  { fileName: 'DailyHoroscopeWidgetProvider.kt', widgetName: 'DailyHoroscopeWidget' },
  { fileName: 'MoonPhaseWidgetProvider.kt', widgetName: 'MoonPhaseWidget' },
  { fileName: 'BigThreeWidgetProvider.kt', widgetName: 'BigThreeWidget' },
];

const WIDGET_INFO_XMLS = [
  'daily_horoscope_widget_info.xml',
  'moon_phase_widget_info.xml',
  'big_three_widget_info.xml',
];

function buildProviderSource(widgetName) {
  const className = `${widgetName}Provider`;
  return `package com.dailyhoroscope.app

import android.content.Context
import android.content.Intent
import expo.modules.widgets.ExpoWidgetsAppWidgetProvider

class ${className} : ExpoWidgetsAppWidgetProvider("${widgetName}") {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == "expo.modules.widgets.ACTION_WIDGET_INTERACTION") {
      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      }
      if (launchIntent != null) {
        context.startActivity(launchIntent)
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
        /(namespace\s+['"]com\.dailyhoroscope\.app['"])/,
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
      const javaDir = path.join(
        projectRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'dailyhoroscope',
        'app'
      );

      for (const { fileName, widgetName } of WIDGET_PROVIDERS) {
        const providerPath = path.join(javaDir, fileName);
        if (fs.existsSync(providerPath)) {
          fs.writeFileSync(providerPath, buildProviderSource(widgetName), 'utf8');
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

      return modConfig;
    },
  ]);

  return config;
}

module.exports = withCosmicWidgetsAndroid;
