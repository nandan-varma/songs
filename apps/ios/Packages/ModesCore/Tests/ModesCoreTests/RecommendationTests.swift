import Foundation
import Testing
@testable import ModesCore

struct RecommendationTests {
    private let encoder = TestEncoder.encoder

    private func song(_ id: String, title: String = "Song", artist: String = "Artist", album: String = "Album",
                      language: String = "hindi", year: Int = 2024, artistIDs: [String] = []) -> SongFeatures {
        SongFeatures(id: id, title: title, artist: artist, album: album, language: language, year: year, artistIDs: artistIDs)
    }

    private func candidate(_ song: SongFeatures, ranks: [Int] = []) -> Candidate {
        Candidate(song: song, features: encoder.features(for: song), source: "test", ranks: ranks)
    }

    @Test func hashingIsStableAndNormalised() {
        let first = FeatureHasher.vector(for: song("1", title: "Love Story", artist: "Arijit Singh"))
        #expect(first == FeatureHasher.vector(for: song("1", title: "Love Story", artist: "Arijit Singh")))
        #expect(first != FeatureHasher.vector(for: song("2", title: "Different", artist: "Someone Else")))
        #expect(first.indices.count == first.values.count)
        #expect(abs(first.values.reduce(Float(0)) { $0 + $1 * $1 } - 1) < 0.001)
    }

    @Test func evidenceMovesSimilarSongsAndRejectionBans() {
        var taste = Taste()
        let seed = song("1", title: "Love Story", artist: "Arijit Singh")
        let similar = song("2", title: "Love Story 2", artist: "Arijit Singh")
        let unrelated = song("3", title: "Heavy Metal", artist: "Someone Else", album: "Other")
        taste.record(seed, .picked, encoder: encoder)
        #expect(taste.learner.mean(encoder.features(for: similar)) > taste.learner.mean(encoder.features(for: unrelated)))
        taste.record(unrelated, .rejected, encoder: encoder)
        #expect(taste.learner.mean(encoder.features(for: unrelated)) < 0)
        #expect(taste.neverAgain == ["3"])
    }

    @Test func skipTargetFollowsHowMuchWasHeard() {
        var early = Taste(), late = Taste()
        early.record(song("1"), .skipped(seconds: 5, fraction: 0.02, autoplay: true), encoder: encoder)
        late.record(song("1"), .skipped(seconds: 180, fraction: 0.9, autoplay: true), encoder: encoder)
        #expect(early.learner.mean(encoder.features(for: song("1"))) < 0)
        #expect(late.learner.mean(encoder.features(for: song("1"))) > 0)
        #expect(early.neverAgain == ["1"])
        #expect(late.neverAgain.isEmpty && late.heard["1"] != nil)
    }

    @Test func earlySkipsOfSongsYouChoseAreNotRemembered() {
        var taste = Taste()
        taste.record(song("1"), .skipped(seconds: 5, fraction: 0.02, autoplay: false), encoder: encoder)
        #expect(taste.neverAgain.isEmpty)
        #expect(taste.learner.observations == 1)
    }

    @Test func pausedLearningStillRemembersBans() {
        var taste = Taste()
        taste.record(song("1"), .rejected, encoder: encoder, learning: false)
        #expect(taste.learner.observations == 0)
        #expect(taste.neverAgain == ["1"])
    }

    @Test func heardSongsCoolDownLongerThanFavorites() {
        var taste = Taste()
        let start = Date(timeIntervalSince1970: 1_000_000)
        taste.record(song("a"), .finished, encoder: encoder, at: start)
        taste.record(song("b"), .finished, encoder: encoder, at: start)
        let threeDays = start.addingTimeInterval(3 * 86_400)
        #expect(taste.isCoolingDown("a", favorites: [], at: threeDays))
        #expect(!taste.isCoolingDown("b", favorites: ["b"], at: threeDays))
        #expect(!taste.isCoolingDown("a", favorites: [], at: start.addingTimeInterval(8 * 86_400)))
        #expect(!taste.isCoolingDown("never", favorites: [], at: start))
    }

    @Test func rankingFiltersBansCooldownAndLanguages() {
        var taste = Taste()
        taste.record(song("banned"), .rejected, encoder: encoder)
        taste.record(song("recent", artist: "C"), .finished, encoder: encoder)
        let candidates = [candidate(song("keep", artist: "A")), candidate(song("banned", artist: "B")),
                          candidate(song("recent", artist: "C")), candidate(song("english", artist: "D", language: "english"))]
        let ranked = Ranker.rank(candidates, taste: taste, request: RankRequest(count: 10, languages: ["hindi"]))
        #expect(ranked.map(\.id) == ["keep"])
    }

    @Test func rankingKeepsArtistsApart() {
        let candidates = (0..<4).map { candidate(song("\($0)", artist: "Same Artist", album: "Album \($0)")) }
        #expect(Ranker.rank(candidates, taste: Taste(), request: RankRequest(count: 4)).count == 1)
    }

    @Test func familiarSongsTakeAtMostAQuarterOfTheSlate() {
        var taste = Taste()
        let old = Date(timeIntervalSince1970: 0)
        let familiar = (0..<8).map { song("f\($0)", title: "Fav \($0)", artist: "F\($0)", album: "FA\($0)") }
        for item in familiar { taste.record(item, .finished, encoder: encoder, at: old) }
        let fresh = (0..<8).map { song("n\($0)", title: "New \($0)", artist: "N\($0)", album: "NA\($0)") }
        let ranked = Ranker.rank((familiar + fresh).map { candidate($0) }, taste: taste, request: RankRequest(count: 8))
        #expect(ranked.count == 8)
        #expect(ranked.filter { $0.id.hasPrefix("f") }.count == 2)
    }

    @Test func suggestedCandidateOutranksAnIdenticalOne() {
        let features = SparseFeatures(indices: [1], values: [1])
        let plain = Candidate(song: song("1", artist: "One", album: "A"), features: features, source: "trending")
        let suggested = Candidate(song: song("2", artist: "Two", album: "B"), features: features, source: "similar", ranks: [0])
        #expect(Ranker.rank([plain, suggested], taste: Taste(), request: RankRequest(count: 2)).map(\.id) == ["2", "1"])
    }

    @Test func poolOnlyCountsRanksFromLiveSeeds() {
        var pool = CandidatePool()
        let target = song("target")
        pool.absorb(seed: "old", songs: [target], encoder: encoder)
        for index in 0..<CandidatePool.liveSeeds { pool.absorb(seed: "s\(index)", songs: [], encoder: encoder) }
        #expect(pool.candidates().first { $0.id == "target" }?.ranks == [])
        pool.absorb(seed: "now", songs: [song("x"), target], encoder: encoder)
        #expect(pool.candidates().first { $0.id == "target" }?.ranks == [1])
    }

    @Test func poolAddsExtraSongsItDoesNotHold() {
        var pool = CandidatePool()
        pool.add([song("a")], source: "artist", encoder: encoder)
        let ids = pool.candidates(adding: [candidate(song("a")), candidate(song("b"))]).map(\.id)
        #expect(ids.sorted() == ["a", "b"])
    }

    @Test func favoriteArtistsComeFromPositiveArtistWeights() {
        var taste = Taste()
        taste.record(song("1", artist: "Liked", artistIDs: ["L"]), .finished, encoder: encoder)
        taste.record(song("2", artist: "Liked", album: "B", artistIDs: ["L"]), .finished, encoder: encoder)
        taste.record(song("3", artist: "Disliked", album: "C", artistIDs: ["D"]), .skipped(seconds: 100, fraction: 0.55, autoplay: true), encoder: encoder)
        taste.record(song("3", artist: "Disliked", album: "C", artistIDs: ["D"]), .rejected, encoder: encoder)
        #expect(taste.favoriteArtists(limit: 3).map(\.id) == ["L"])
    }

    @Test func tasteRoundTrips() throws {
        var taste = Taste()
        taste.record(song("1"), .finished, encoder: encoder)
        taste.record(song("2"), .rejected, encoder: encoder)
        let decoded = try PropertyListDecoder().decode(Taste.self, from: PropertyListEncoder().encode(taste))
        #expect(decoded.learner.observations == 2)
        #expect(decoded.neverAgain == ["2"])
        #expect(decoded.heard.keys.sorted() == ["1"])
        #expect(decoded.songs["1"] != nil)
    }
}