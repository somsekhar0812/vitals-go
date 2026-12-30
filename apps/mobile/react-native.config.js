// pnpm links packages, and Expo 53 cannot load Expo's own settings through that
// link. It then guesses a class name that does not exist and the Android build
// fails, so the right name is given here. Check if this is still needed after
// upgrading Expo.
module.exports = {
  dependencies: {
    expo: {
      platforms: {
        android: { packageImportPath: "import expo.modules.ExpoModulesPackage;" },
      },
    },
  },
};
