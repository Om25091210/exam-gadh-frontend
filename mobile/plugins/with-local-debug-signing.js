const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withLocalDebugSigning(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('Local Android debug signing requires a Groovy app/build.gradle file.');
    }

    let contents = config.modResults.contents;
    const replacements = [
      [
        "storeFile file('debug.keystore')",
        `storeFile file(System.getProperty('user.home') + '/.android/debug.keystore')`,
      ],
      ["keyAlias 'androiddebugkey'", "keyAlias 'AndroidDebugKey'"],
    ];

    for (const [generated, local] of replacements) {
      if (contents.includes(local)) continue;
      if (!contents.includes(generated)) {
        throw new Error(`Could not find expected Android debug signing setting: ${generated}`);
      }
      contents = contents.replace(generated, local);
    }

    config.modResults.contents = contents;
    return config;
  });
};
