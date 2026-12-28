const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

const config = {
  maxWorkers: 1,
  resolver: {
    blockList: [/.*[/\\](android|ios)[/\\]build[/\\].*/],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
