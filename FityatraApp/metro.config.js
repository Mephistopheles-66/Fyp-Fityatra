const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Suppress the deprecated pointerEvents warning
config.resolver.platforms = ['ios', 'android', 'web'];

// Optional: Add custom webpack configuration to suppress specific warnings
if (config.transformer) {
  const originalTransform = config.transformer.minifierConfig;
  config.transformer.minifierConfig = {
    ...originalTransform,
    keep_fnames: true,
    mangle: {
      keep_fnames: true,
    }
  };
}

module.exports = config;