import SwiftUI
import WidgetKit

// Исходное имя группы; должно совпадать с APP_GROUP в src/widgets/shared.ts и ios.entitlements в app.json.
private let defaultAppGroup = "group.com.veravdetalyah.app"

/// Группы приложений из профиля подписи этого расширения. Sideloadly/AltStore при переподписи меняют имя группы,
/// поэтому жёстко прописанное имя может указывать не на тот контейнер.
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

struct DailyVerse: Decodable {
    var d: String
    var t: String
    var r: String
}

struct StreakPayload: Decodable {
    var current: Int
    var best: Int
    var todayDone: Int
    var last7: String
    var days: String
    var title: String
    var label: String
    var appName: String
    // Новые поля необязательны: старые данные из прежней версии приложения тоже читаются.
    var doneDays: String?
    var weekLabels: String?
    var verseTitle: String?
    var verseText: String?
    var verseRef: String?
    var verses: [DailyVerse]?

    static let placeholder = StreakPayload(
        current: 0, best: 0, todayDone: 0, last7: "0000000",
        days: "Пн,Вт,Ср,Чт,Пт,Сб,Вс", title: "Дней подряд", label: "Лучшая серия", appName: "Вера в деталях",
        doneDays: nil, weekLabels: nil, verseTitle: "Стих дня", verseText: nil, verseRef: nil, verses: nil
    )

    static func load() -> StreakPayload {
        var groups = provisionedAppGroups()
        if !groups.contains(defaultAppGroup) { groups.append(defaultAppGroup) }
        for group in groups {
            if let defaults = UserDefaults(suiteName: group),
               let json = defaults.string(forKey: "streak"),
               let data = json.data(using: .utf8),
               let payload = try? JSONDecoder().decode(StreakPayload.self, from: data) {
                return payload
            }
        }
        return .placeholder
    }
}

private func dayKey(_ d: Date) -> String {
    let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
}

/// Что показать на конкретную дату: серия и звёзды пересчитываются от этой даты, а не от момента, когда приложение сохранило данные.
struct WidgetView {
    let current: Int
    let marks: [Bool]
    let labels: [String]
    let verseText: String?
    let verseRef: String?

    init(payload p: StreakPayload, date: Date) {
        let cal = Calendar.current
        if let raw = p.doneDays, let week = p.weekLabels?.split(separator: ",").map(String.init), week.count == 7 {
            let done = Set(raw.split(separator: ",").map(String.init))
            let today = cal.startOfDay(for: date)
            var cursor = done.contains(dayKey(today)) ? today : (cal.date(byAdding: .day, value: -1, to: today) ?? today)
            var n = 0
            while done.contains(dayKey(cursor)) && n < 5000 {
                n += 1
                cursor = cal.date(byAdding: .day, value: -1, to: cursor) ?? cursor
            }
            current = n
            var m: [Bool] = []
            var l: [String] = []
            for i in 0..<7 {
                let day = cal.date(byAdding: .day, value: i - 6, to: today) ?? today
                m.append(done.contains(dayKey(day)))
                // weekday: 1 = воскресенье; подписи идут с понедельника.
                l.append(week[(cal.component(.weekday, from: day) + 5) % 7])
            }
            marks = m
            labels = l
        } else {
            current = p.current
            marks = Array(p.last7).map { $0 == "1" }
            labels = p.days.split(separator: ",").map(String.init)
        }
        if let v = p.verses?.first(where: { $0.d == dayKey(date) }) {
            verseText = v.t
            verseRef = v.r
        } else if p.verses == nil || p.verses?.isEmpty == true {
            verseText = p.verseText?.isEmpty == false ? p.verseText : nil
            verseRef = p.verseRef
        } else {
            verseText = nil
            verseRef = nil
        }
    }
}

struct StreakEntry: TimelineEntry {
    let date: Date
    let payload: StreakPayload
}

struct StreakProvider: TimelineProvider {
    func placeholder(in context: Context) -> StreakEntry {
        StreakEntry(date: Date(), payload: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (StreakEntry) -> Void) {
        completion(StreakEntry(date: Date(), payload: StreakPayload.load()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<StreakEntry>) -> Void) {
        let payload = StreakPayload.load()
        let cal = Calendar.current
        let now = Date()
        // Записи на каждую полночь: после смены дня виджет сам сдвигает звёзды и меняет стих, даже без запуска приложения.
        var entries = [StreakEntry(date: now, payload: payload)]
        for i in 1...7 {
            if let midnight = cal.date(byAdding: .day, value: i, to: cal.startOfDay(for: now)) {
                entries.append(StreakEntry(date: midnight, payload: payload))
            }
        }
        let refresh = cal.date(byAdding: .hour, value: 6, to: now) ?? now.addingTimeInterval(21600)
        completion(Timeline(entries: entries, policy: .after(refresh)))
    }
}

struct StreakWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: StreakEntry
    private let gold = Color(red: 0.96, green: 0.65, blue: 0.14)
    private let dim = Color(red: 0.23, green: 0.26, blue: 0.34)
    private let soft = Color(red: 0.72, green: 0.76, blue: 0.82)

    var body: some View {
        let p = entry.payload
        let v = WidgetView(payload: p, date: entry.date)
        VStack(alignment: .leading, spacing: 6) {
            Text(p.appName)
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(soft)
                .lineLimit(1)
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Image(systemName: "star.fill").foregroundColor(gold).font(.system(size: 22))
                Text("\(v.current)")
                    .font(.system(size: 30, weight: .heavy))
                    .foregroundColor(.white)
                Text(p.title)
                    .font(.system(size: 11))
                    .foregroundColor(soft)
                    .lineLimit(1)
            }
            HStack(spacing: 0) {
                ForEach(0..<7, id: \.self) { i in
                    VStack(spacing: 2) {
                        Image(systemName: "star.fill")
                            .font(.system(size: 11))
                            .foregroundColor(i < v.marks.count && v.marks[i] ? gold : dim)
                        Text(i < v.labels.count ? v.labels[i] : "")
                            .font(.system(size: 8))
                            .foregroundColor(Color(red: 0.49, green: 0.53, blue: 0.6))
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            if family != .systemSmall, let text = v.verseText {
                Spacer(minLength: 2)
                Text((p.verseTitle ?? "").uppercased())
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(gold)
                Text("«\(text)»")
                    .font(.system(size: family == .systemLarge ? 15 : 12))
                    .foregroundColor(.white)
                    .lineLimit(family == .systemLarge ? 10 : 3)
                    .minimumScaleFactor(0.85)
                if let ref = v.verseRef {
                    Text(ref)
                        .font(.system(size: 10))
                        .foregroundColor(soft)
                        .lineLimit(1)
                }
            } else {
                Spacer(minLength: 0)
            }
        }
        .containerBackground(for: .widget) {
            Color(red: 0.06, green: 0.08, blue: 0.11)
        }
    }
}

struct StreakWidget: Widget {
    let kind = "StreakWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: StreakProvider()) { entry in
            StreakWidgetView(entry: entry)
        }
        .configurationDisplayName("Вера в деталях")
        .description("Серия дней со звёздами и стих дня")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

@main
struct StreakWidgetBundle: WidgetBundle {
    var body: some Widget {
        StreakWidget()
    }
}
