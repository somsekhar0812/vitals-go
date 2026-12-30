/**
 * Adds the Firebase file that Android phone notifications need. Expo's build
 * servers put its location in GOOGLE_SERVICES_JSON; without it, the app still
 * builds and works, only without phone notifications. See docs/DEPLOY.md.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
});
