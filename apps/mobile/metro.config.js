const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The websites use a newer React than the mobile app. Some packages do not say
// which one they need, so always give them the mobile app's own copy: two copies
// of React in one app show a blank screen.
const single = ["react", "react-dom", "react-native"];
const original = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  const owner = single.find((item) => name === item || name.startsWith(`${item}/`));
  const from = owner ? { ...context, originModulePath: path.join(__dirname, "package.json") } : context;
  return (original ?? context.resolveRequest)(from, name, platform);
};

module.exports = config;
