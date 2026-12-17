import Foundation
import ModesCore

actor RecommendationEngine {
    private let encoder: SongEncoder
    private var pool = CandidatePool()
    private var familiarFeatures: [String: SparseFeatures] = [:]

    init(encoder: SongEncoder) { self.encoder = encoder }

    var isEmpty: Bool { pool.count == 0 }

    func hasSeed(_ id: String) -> Bool { pool.seeds.contains(id) }

    func apply(seeded: [(seed: String, songs: [SongFeatures])], batches: [(songs: [SongFeatures], source: String)]) {
        for (seed, songs) in seeded { pool.absorb(seed: seed, songs: songs, encoder: encoder) }
        for (songs, source) in batches { pool.add(songs, source: source, encoder: encoder) }
    }

    func clear() { pool = CandidatePool() }

    func rank(taste: Taste, request: RankRequest) -> [Candidate] {
        if familiarFeatures.count > taste.songs.count + 500 {
            familiarFeatures = familiarFeatures.filter { taste.songs[$0.key] != nil }
        }
        var familiar: [Candidate] = []
        for song in taste.songs.values where !pool.contains(song.id) {
            let features = familiarFeatures[song.id] ?? encoder.features(for: song)
            familiarFeatures[song.id] = features
            familiar.append(Candidate(song: song, features: features, source: "familiar"))
        }
        return Ranker.rank(pool.candidates(adding: familiar), taste: taste, request: request)
    }
}