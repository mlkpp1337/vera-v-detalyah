import ExpoModulesCore
import WidgetKit

/// Группы приложений из профиля подписи. Sideloadly/AltStore при переподписи дописывают к имени группы ID команды,
/// поэтому имя из app.json может не существовать на устройстве.
private func provisionedAppGroups() -> [String] {
  guard
    let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
    let data = try? Data(contentsOf: url),
    let raw = String(data: data, encoding: .isoLatin1),
    let start = raw.range(of: "<?xml"),
    let end = raw.range(of: "</plist>", range: start.upperBound..<raw.endIndex),
    let plistData = String(raw[start.lowerBound..<end.upperBound]).data(using: .isoLatin1),
    let plist = try? PropertyListSerialization.propertyList(from: plistData, format: nil) as? [String: Any],
    let ents = plist["Entitlements"] as? [String: Any],
    let groups = ents["com.apple.security.application-groups"] as? [String]
  else { return [] }
  return groups
}

public class WidgetBridgeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WidgetBridge")

    /// Пишет JSON виджета во все группы, контейнер которых реально доступен приложению.
    /// Возвращает найденные в профиле группы и те, куда запись действительно ушла.
    Function("publish") { (json: String, fallbackGroup: String) -> [String: Any] in
      var candidates = provisionedAppGroups()
      if !candidates.contains(fallbackGroup) { candidates.append(fallbackGroup) }
      var shared: [String] = []
      for group in candidates {
        // nil — группы нет в подписи приложения: UserDefaults тогда молча пишет в личный контейнер, и виджет ничего не видит.
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else { continue }
        shared.append(group)
        if let defaults = UserDefaults(suiteName: group) {
          defaults.set(json, forKey: "streak")
          defaults.synchronize()
        }
        if let data = json.data(using: .utf8) {
          try? data.write(to: dir.appendingPathComponent("widget-streak.json"), options: .atomic)
        }
      }
      WidgetCenter.shared.reloadAllTimelines()
      return ["groups": candidates, "shared": shared]
    }
  }
}
