import Foundation
import ModesCore

enum Appearance: String, Codable, CaseIterable {
    case system, light, dark

    var title: String { rawValue.capitalized }
}

struct AppSettings: Codable, Equatable {
    var languages: [String] = []
    var personalizationPaused = false
    var wifiQuality = QualityPreference.high
    var cellularQuality = QualityPreference.normal
    var dataSaver = false
    var autoplay = true
    var allowExplicit = true
    var resumeOnLaunch = true
    var appearance = Appearance.system
    var haptics = true
    var tintedPlayer = true

    init() {}

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        func value<T: Decodable>(_ key: CodingKeys, _ fallback: T) -> T {
            (try? container.decodeIfPresent(T.self, forKey: key)) ?? fallback
        }
        languages = value(.languages, languages)
        personalizationPaused = value(.personalizationPaused, personalizationPaused)
        wifiQuality = value(.wifiQuality, wifiQuality)
        cellularQuality = value(.cellularQuality, cellularQuality)
        dataSaver = value(.dataSaver, dataSaver)
        autoplay = value(.autoplay, autoplay)
        allowExplicit = value(.allowExplicit, allowExplicit)
        resumeOnLaunch = value(.resumeOnLaunch, resumeOnLaunch)
        appearance = value(.appearance, appearance)
        haptics = value(.haptics, haptics)
        tintedPlayer = value(.tintedPlayer, tintedPlayer)
    }
}

struct EventRecord: Codable {
    var t = Date()
    var type: String
    var song: String?
    var frac: Double?
    var note: String?
    var source: String?
    var model: String?
    var heard: Double?
    var pauses: Int?
    var seeksBack: Int?
    var seeksForward: Int?
}

typealias LibraryItem = ModesCore.LibraryItem
