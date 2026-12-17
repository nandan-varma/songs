import Foundation

public enum PlaybackSignal: Sendable {
    case finished
    case skipped(seconds: Double, fraction: Double, autoplay: Bool)
    case favorite
    case rejected
    case picked
}

public struct Taste: Codable, Sendable {
    public static let earlySkipSeconds = 30.0
    public static let favoriteCooldown: TimeInterval = 2 * 86_400
    public static let heardCooldown: TimeInterval = 7 * 86_400
    static let songCapacity = 3_000
    static let listCapacity = 1_000

    public var learner = SparseLearner()
    public private(set) var banned: [String] = []
    public private(set) var earlySkips: [String] = []
    public private(set) var heard: [String: Date] = [:]
    public private(set) var finished: [String] = []
    public private(set) var songs: [String: SongFeatures] = [:]
    private var songOrder: [String] = []

    public init() {}

    public mutating func record(_ song: SongFeatures, _ signal: PlaybackSignal, encoder: SongEncoder,
                                learning: Bool = true, at now: Date = .now) {
        func learn(_ target: Float, _ weight: Float) {
            guard learning else { return }
            learner.observe(encoder.features(for: song), target: target, weight: weight)
        }
        switch signal {
        case .finished:
            learn(1, 1)
            heard[song.id] = now
            append(song.id, to: &finished, capacity: 200)
            remember(song)
        case .skipped(let seconds, let fraction, let autoplay):
            let clamped = min(max(fraction, 0), 1)
            learn(Float(2 * clamped - 1), 1)
            if autoplay, seconds < Self.earlySkipSeconds { append(song.id, to: &earlySkips, capacity: Self.listCapacity * 3) }
            if clamped >= 0.5 { heard[song.id] = now; remember(song) }
        case .favorite:
            learn(1, 4)
            remember(song)
        case .rejected:
            learn(-1, 3)
            append(song.id, to: &banned, capacity: Self.listCapacity)
        case .picked:
            learn(1, 2)
        }
        if heard.count > Self.songCapacity {
            let keep = Self.songCapacity * 9 / 10
            for (id, _) in heard.sorted(by: { $0.value < $1.value }).prefix(heard.count - keep) { heard[id] = nil }
        }
    }

    public mutating func remember(_ song: SongFeatures) {
        if songs.updateValue(song, forKey: song.id) == nil { songOrder.append(song.id) }
        if songOrder.count > Self.songCapacity {
            for id in songOrder.prefix(songOrder.count - Self.songCapacity) { songs[id] = nil }
            songOrder.removeFirst(songOrder.count - Self.songCapacity)
        }
    }

    public var neverAgain: Set<String> { Set(banned).union(earlySkips) }

    public func isCoolingDown(_ id: String, favorites: Set<String>, at now: Date) -> Bool {
        guard let last = heard[id] else { return false }
        let wait = favorites.contains(id) ? Self.favoriteCooldown : Self.heardCooldown
        return now.timeIntervalSince(last) < wait
    }

    public func favoriteArtists(limit: Int) -> [(id: String, name: String)] {
        var best: [String: (name: String, weight: Float)] = [:]
        for id in Set(finished).union(heard.keys) {
            guard let song = songs[id], let artistID = song.artistIDs.first, let name = song.artistNames.first else { continue }
            let weight = learner.weight(ofToken: "a|" + name)
            if weight > 0, best[artistID] == nil { best[artistID] = (name, weight) }
        }
        return best.sorted { $0.value.weight > $1.value.weight }.prefix(limit).map { ($0.key, $0.value.name) }
    }

    private func append(_ id: String, to list: inout [String], capacity: Int) {
        list.removeAll { $0 == id }
        list.append(id)
        if list.count > capacity { list.removeFirst(list.count - capacity) }
    }
}