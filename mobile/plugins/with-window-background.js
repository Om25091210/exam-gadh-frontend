// Paints the Android window with the app's own background colour. Without it the window behind the first screen transition
// (right after the splash) is the system default, which shows as a black flash for a moment.
const { withAndroidColors, withAndroidStyles, AndroidConfig } = require('@expo/config-plugins');

const COLOR = '#EEF0F8';

module.exports = function withWindowBackground(config) {
  config = withAndroidColors(config, (c) => {
    c.modResults = AndroidConfig.Colors.assignColorValue(c.modResults, { name: 'examgadh_window_bg', value: COLOR });
    return c;
  });
  return withAndroidStyles(config, (c) => {
    const styles = c.modResults.resources.style ?? [];
    const theme = styles.find((s) => s.$.name === 'AppTheme');
    if (theme) {
      theme.item = (theme.item ?? []).filter((i) => i.$.name !== 'android:windowBackground');
      theme.item.push({ $: { name: 'android:windowBackground' }, _: '@color/examgadh_window_bg' });
    }
    return c;
  });
};
