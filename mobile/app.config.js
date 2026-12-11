// Extends app.json. Push notifications need the Firebase file `google-services.json` (Firebase console > Project settings >
// Your apps > Android > com.examgadh.app). Put it next to this file (or point FIREBASE_GOOGLE_SERVICES at it, e.g. an EAS file
// secret). Without it the app still builds and works; it just cannot receive push notifications.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const file = process.env.FIREBASE_GOOGLE_SERVICES || './google-services.json';
  const has = fs.existsSync(path.resolve(__dirname, file));
  return { ...config, android: { ...config.android, ...(has ? { googleServicesFile: file } : {}) } };
};
