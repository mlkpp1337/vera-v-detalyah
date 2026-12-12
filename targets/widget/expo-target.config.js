/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'StreakWidget',
  deploymentTarget: '17.0',
  colors: {
    $accent: '#F5A623',
    $widgetBackground: '#0F141D',
  },
  entitlements: {
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
