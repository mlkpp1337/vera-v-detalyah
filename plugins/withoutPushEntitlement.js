// iOS-сборка подписывается через Sideloadly бесплатным Apple ID, а он не даёт права на push (aps-environment).
// expo-notifications добавляет это право; убираем его, чтобы подпись не падала. Push на iOS требует платного аккаунта Apple.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
};
