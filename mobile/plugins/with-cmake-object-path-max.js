const { withAppBuildGradle } = require('@expo/config-plugins');

const CMAKE_OBJECT_PATH_MAX = 240;

module.exports = function withCmakeObjectPathMax(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('The CMake path-length setting requires a Groovy app/build.gradle file.');
    }

    const contents = config.modResults.contents;
    const argument = `-DCMAKE_OBJECT_PATH_MAX=${CMAKE_OBJECT_PATH_MAX}`;
    if (contents.includes(argument)) return config;

    const defaultConfig = contents.match(/(^[ \t]*defaultConfig[ \t]*\{[ \t]*\r?\n)/m);
    if (!defaultConfig) {
      throw new Error('Could not find the defaultConfig block in app/build.gradle.');
    }

    config.modResults.contents = contents.replace(
      defaultConfig[0],
      `${defaultConfig[0]}        externalNativeBuild {\n          cmake {\n            arguments "${argument}"\n          }\n        }\n`,
    );
    return config;
  });
};
