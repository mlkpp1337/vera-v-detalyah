import SwiftUI
import WidgetKit

// Должно совпадать с APP_GROUP в src/widgets/shared.ts и ios.entitlements в app.json.
private let appGroup = "group.com.veravdetalyah.app"

struct StreakPayload: Decodable {
    var current: Int
    var best: Int
    var todayDone: Int
    var last7: String
    var days: String
    var title: String
    var label: String
    var appName: String

    static let placeholder = StreakPayload(
        current: 0, best: 0, todayDone: 0, last7: "0000000",
        days: "Пн,Вт,Ср,Чт,Пт,Сб,Вс", title: "Дней подряд", label: "Лучшая серия", appName: "Вера в деталях"
    )

    static func load() -> StreakPayload {
        guard
            let defaults = UserDefaults(suiteName: appGroup),
            let json = defaults.string(forKey: "streak"),
            let data = json.data(using: .utf8),
            let payload = try? JSONDecoder().decode(StreakPayload.self, from: data)
        else { return .placeholder }
        return payload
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
        let entry = StreakEntry(date: Date(), payload: StreakPayload.load())
        // Данные обновляет приложение (reloadWidget); периодическое перечтение — страховка.
        let next = Calendar.current.date(byAdding: .hour, value: 1, to: Date()) ?? Date().addingTimeInterval(3600)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

struct StreakWidgetView: View {
    let entry: StreakEntry
    private let gold = Color(red: 0.96, green: 0.65, blue: 0.14)
    private let dim = Color(red: 0.23, green: 0.26, blue: 0.34)

    var body: some View {
        let p = entry.payload
        let marks = Array(p.last7)
        let days = p.days.split(separator: ",").map(String.init)
        VStack(alignment: .leading, spacing: 6) {
            Text(p.appName)
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(Color(red: 0.72, green: 0.76, blue: 0.82))
                .lineLimit(1)
            HStack(spacing: 6) {
                Image(systemName: "star.fill").foregroundColor(gold).font(.system(size: 24))
                Text("\(p.current)")
                    .font(.system(size: 32, weight: .heavy))
                    .foregroundColor(.white)
            }
            Text(p.title)
                .font(.system(size: 11))
                .foregroundColor(Color(red: 0.72, green: 0.76, blue: 0.82))
            Spacer(minLength: 0)
            HStack(spacing: 0) {
                ForEach(0..<7, id: \.self) { i in
                    VStack(spacing: 2) {
                        Image(systemName: "star.fill")
                            .font(.system(size: 11))
                            .foregroundColor(i < marks.count && marks[i] == "1" ? gold : dim)
                        Text(i < days.count ? days[i] : "")
                            .font(.system(size: 8))
                            .foregroundColor(Color(red: 0.49, green: 0.53, blue: 0.6))
                    }
                    .frame(maxWidth: .infinity)
                }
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
        .description("Серия дней со звёздами")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@main
struct StreakWidgetBundle: WidgetBundle {
    var body: some Widget {
        StreakWidget()
    }
}
