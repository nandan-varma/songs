import Foundation

public struct Candidate: Sendable, Identifiable {
    public let song: SongFeatures
    public let features: SparseFeatures
    public let source: String
    public let ranks: [Int]
    public var id: String { song.id }

    public init(song: SongFeatures, features: SparseFeatures, source: String, ranks: [Int] = []) {
        self.song = song; self.features = features; self.source = source; self.ranks = ranks
    }
}

public struct CandidatePool: Sendable {
    public static let liveSeeds = 10
    public static let capacity = 3_000

    private struct Entry: Sendable {
        var song: SongFeatures
        var features: SparseFeatures
        var source: String
        var ranks: [String: Int]
        var touched: Int
    }

    private var entries: [String: Entry] = [:]
    public private(set) var seeds: [String] = []
    private var tick = 0

    public init() {}

    public var count: Int { entries.count }

    public mutating func absorb(seed: String, songs: [SongFeatures], encoder: SongEncoder) {
        seeds.removeAll { $0 == seed }
        seeds.append(seed)
        if seeds.count > Self.liveSeeds { seeds.removeFirst(seeds.count - Self.liveSeeds) }
        for (rank, song) in songs.enumerated() {
            insert(song, source: "similar", encoder: encoder)
            entries[song.id]?.ranks[seed] = rank
        }
        evict()
    }

    public mutating func add(_ songs: [SongFeatures], source: String, encoder: SongEncoder) {
        for song in songs { insert(song, source: source, encoder: encoder) }
        evict()
    }

    public func contains(_ id: String) -> Bool { entries[id] != nil }

    public func candidates(adding extra: [Candidate] = []) -> [Candidate] {
        let live = Set(seeds)
        let held = entries.values.sorted { $0.touched > $1.touched }.map { entry in
            Candidate(song: entry.song, features: entry.features, source: entry.source,
                      ranks: entry.ranks.compactMap { live.contains($0.key) ? $0.value : nil })
        }
        return held + extra.filter { entries[$0.id] == nil }
    }

    private mutating func insert(_ song: SongFeatures, source: String, encoder: SongEncoder) {
        tick += 1
        if entries[song.id] != nil {
            entries[song.id]?.touched = tick
        } else {
            entries[song.id] = Entry(song: song, features: encoder.features(for: song), source: source, ranks: [:], touched: tick)
        }
    }

    private mutating func evict() {
        guard entries.count > Self.capacity else { return }
        for entry in entries.values.sorted(by: { $0.touched < $1.touched }).prefix(entries.count - Self.capacity) {
            entries[entry.song.id] = nil
        }
    }
}