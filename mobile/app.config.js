// Extends app.json. Push notifications need the Firebase file `google-services.json` (Firebase console > Project settings >
// Your apps > Android > com.examgadh.app). Put it next to this file (or point FIREBASE_GOOGLE_SERVICES at it, e.g. an EAS file
// secret). Without it the app still builds and works; it just cannot receive push notifications.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const file = process.env.FIREBASE_GOOGLE_SERVICES || './google-services.json';
  const has = fs.existsSync(path.resolve(__dirname, file));
  // CI sets APP_VERSION_CODE (run number) so every Play upload has a higher code than the last; locally app.json's value is used.
  const code = Number(process.env.APP_VERSION_CODE);
  return { ...config, android: { ...config.android, ...(Number.isInteger(code) && code > 0 ? { versionCode: code } : {}), ...(has ? { googleServicesFile: file } : {}) } };
};
