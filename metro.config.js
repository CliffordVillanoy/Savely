const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The local Android build tools are no part of the app, and watching their files slows Metro down.
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(/[\\/]\.android-tools[\\/].*/);

module.exports = config;
