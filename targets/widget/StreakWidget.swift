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
    var lang: String?
    var inRow: String?
    var bestText: String?
    var signedIn: Int?
    var signInHint: String?
    /// Не из JSON: true, когда данных от приложения нет (общая папка недоступна).
    var noData: Bool? = nil

    static let placeholder = StreakPayload(
        current: 0, best: 0, todayDone: 0, last7: "0000000",
        days: "Пн,Вт,Ср,Чт,Пт,Сб,Вс", title: "Дней подряд", label: "Лучшая серия", appName: "Вера в деталях",
        doneDays: nil, weekLabels: nil, verseTitle: "Стих дня", verseText: nil, verseRef: nil, verses: nil,
        lang: nil, inRow: nil, bestText: nil, signedIn: nil, signInHint: nil
    )

    /// Без данных из приложения подписи берутся по языку телефона.
    static func fallback() -> StreakPayload {
        var p = placeholder
        let lang = deviceLang()
        p.lang = lang
        switch lang {
        case "en":
            p.days = "Mo,Tu,We,Th,Fr,Sa,Su"; p.title = "Day streak"; p.label = "Best streak"; p.appName = "Faith in Detail"
            p.verseTitle = "Verse of the day"; p.inRow = "in a row"
        case "kk":
            p.days = "Дс,Сс,Ср,Бс,Жм,Сб,Жс"; p.title = "Қатарынан күндер"; p.label = "Ең үздік серия"; p.appName = "Сенім егжей-тегжейімен"
            p.verseTitle = "Күн аяты"; p.inRow = "қатарынан"
        default:
            p.inRow = "подряд"
        }
        p.weekLabels = p.days
        p.noData = true
        switch lang {
        case "en": p.signInHint = "Open the app to see your streak"
        case "kk": p.signInHint = "Серияны көру үшін қолданбаны аш"
        default: p.signInHint = "Открой приложение, чтобы увидеть серию"
        }
        return p
    }

    static func load() -> StreakPayload {
        var groups = provisionedAppGroups()
        if !groups.contains(defaultAppGroup) { groups.append(defaultAppGroup) }
        for group in groups {
            // Сначала файл в общем контейнере (его пишет modules/widget-bridge), потом UserDefaults группы.
            if let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group),
               let data = try? Data(contentsOf: dir.appendingPathComponent("widget-streak.json")),
               let payload = try? JSONDecoder().decode(StreakPayload.self, from: data) {
                return payload
            }
            if let defaults = UserDefaults(suiteName: group),
               let json = defaults.string(forKey: "streak"),
               let data = json.data(using: .utf8),
               let payload = try? JSONDecoder().decode(StreakPayload.self, from: data) {
                return payload
            }
        }
        return fallback()
    }
}

private func deviceLang() -> String {
    let code = String((Locale.preferredLanguages.first ?? "ru").prefix(2))
    return code == "en" || code == "kk" ? code : "ru"
}

/// «1 день, 2 дня, 5 дней» — та же логика, что dayWord в src/i18n/plural.ts.
func dayWord(_ lang: String, _ n: Int) -> String {
    let a = abs(n)
    if lang == "en" { return a == 1 ? "day" : "days" }
    if lang == "kk" { return "күн" }
    let d10 = a % 10, d100 = a % 100
    if d10 == 1 && d100 != 11 { return "день" }
    if d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14) { return "дня" }
    return "дней"
}

/// Номер дня как в dailyVerse.ts: Date.UTC(год, месяц, число) / сутки, по местной дате.
private func dayIndex(_ d: Date) -> Int {
    let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
    var utc = Calendar(identifier: .gregorian)
    utc.timeZone = TimeZone(identifier: "UTC") ?? .current
    let midnight = utc.date(from: DateComponents(year: c.year, month: c.month, day: c.day)) ?? d
    return Int(floor(midnight.timeIntervalSince1970 / 86400))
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
        } else if !builtinVerses.isEmpty {
            // Приложение не передало стих на эту дату — берём встроенный, чтобы стих дня был всегда.
            let count = builtinVerses.count
            let b = builtinVerses[((dayIndex(date) % count) + count) % count]
            let en = (p.lang ?? deviceLang()) == "en"
            verseText = en ? b.enText : b.ruText
            verseRef = en ? b.enRef : b.ruRef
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
        let small = family == .systemSmall
        let large = family == .systemLarge
        let lang = p.lang ?? deviceLang()
        let streakLabel = p.inRow.map { "\(dayWord(lang, v.current)) \($0)" } ?? p.title
        // Серии нет, если не вошёл в аккаунт или приложение не смогло передать данные.
        let hideStreak = p.noData == true || p.signedIn == 0
        VStack(alignment: .leading, spacing: large ? 12 : (small ? 4 : 6)) {
            if !small {
                Text(p.appName)
                    .font(.system(size: large ? 13 : 11, weight: .semibold))
                    .foregroundColor(soft)
                    .lineLimit(1)
            }
            if hideStreak {
                HStack(spacing: 6) {
                    Image(systemName: "star").foregroundColor(dim).font(.system(size: small ? 14 : 18))
                    Text(p.signInHint ?? "")
                        .font(.system(size: small ? 10 : 12))
                        .foregroundColor(soft)
                        .lineLimit(2)
                        .minimumScaleFactor(0.8)
                }
            } else {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Image(systemName: "star.fill").foregroundColor(gold).font(.system(size: large ? 30 : (small ? 18 : 22)))
                    Text("\(v.current)")
                        .font(.system(size: large ? 44 : (small ? 24 : 30), weight: .heavy))
                        .foregroundColor(.white)
                        .lineLimit(1)
                    Text(streakLabel)
                        .font(.system(size: large ? 15 : 11))
                        .foregroundColor(soft)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                }
                HStack(spacing: 0) {
                    ForEach(0..<7, id: \.self) { i in
                        VStack(spacing: large ? 4 : 2) {
                            Image(systemName: "star.fill")
                                .font(.system(size: large ? 20 : 11))
                                .foregroundColor(i < v.marks.count && v.marks[i] ? gold : dim)
                            Text(i < v.labels.count ? v.labels[i] : "")
                                .font(.system(size: large ? 12 : 8))
                                .foregroundColor(Color(red: 0.49, green: 0.53, blue: 0.6))
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
            if let text = v.verseText {
                if large { Spacer(minLength: 4) }
                VStack(alignment: .leading, spacing: large ? 8 : 3) {
                    if !small {
                        Text((p.verseTitle ?? "").uppercased())
                            .font(.system(size: large ? 12 : 9, weight: .bold))
                            .foregroundColor(gold)
                    }
                    Text("«\(text)»")
                        .font(.system(size: large ? 22 : (small ? 10 : 12), weight: large ? .medium : .regular))
                        .foregroundColor(.white)
                        .lineLimit(large ? 9 : 3)
                        .minimumScaleFactor(large ? 0.6 : 0.8)
                    if let ref = v.verseRef {
                        Text(ref)
                            .font(.system(size: large ? 14 : (small ? 8 : 10)))
                            .foregroundColor(soft)
                            .lineLimit(1)
                    }
                }
                if large { Spacer(minLength: 4) }
            }
            if !large { Spacer(minLength: 0) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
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
