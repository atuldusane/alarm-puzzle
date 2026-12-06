// Xcode's user-script sandbox blocks React Native's "Bundle React Native code and images"
// phase from writing ip.txt into the .app on device builds. Turn it off for the app target.
const { withXcodeProject } = require('expo/config-plugins');

module.exports = function withNoScriptSandbox(config) {
  return withXcodeProject(config, (cfg) => {
    const configs = cfg.modResults.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const settings = configs[key].buildSettings;
      if (settings) settings.ENABLE_USER_SCRIPT_SANDBOXING = 'NO';
    }
    return cfg;
  });
};
