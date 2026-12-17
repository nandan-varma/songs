import Foundation

public enum SuggestionPrior {
    public static let weight: Float = 0.15
    public static let cap: Float = 0.5

    public static func bonus(ranks: [Int]) -> Float {
        let total = ranks.reduce(Float(0)) { $0 + 1 / (1 + Float(max(0, $1)) / 5) }
        return min(cap, weight * total)
    }
}

public struct RankRequest: Sendable {
    public var count: Int
    public var excluded: Set<String>
    public var languages: Set<String>
    public var favorites: Set<String>
    public var previousArtist: String
    public var now: Date
    public var maxPerArtist: Int

    public init(count: Int, excluded: Set<String> = [], languages: Set<String> = [], favorites: Set<String> = [],
                previousArtist: String = "", now: Date = .now, maxPerArtist: Int = 2) {
        self.count = count; self.excluded = excluded; self.languages = languages; self.favorites = favorites
        self.previousArtist = previousArtist; self.now = now; self.maxPerArtist = maxPerArtist
    }
}

public enum Ranker {
    public static func rank(_ candidates: [Candidate], taste: Taste, request: RankRequest) -> [Candidate] {
        let never = taste.neverAgain
        var scored: [(candidate: Candidate, score: Float, position: Int)] = []
        for (position, candidate) in candidates.enumerated() {
            let song = candidate.song
            guard !request.excluded.contains(song.id), !never.contains(song.id),
                  !taste.isCoolingDown(song.id, favorites: request.favorites, at: request.now) else { continue }
            if !request.languages.isEmpty, !request.languages.contains(song.language.lowercased()) { continue }
            scored.append((candidate, taste.learner.mean(candidate.features) + SuggestionPrior.bonus(ranks: candidate.ranks), position))
        }
        scored.sort { $0.score == $1.score ? $0.position < $1.position : $0.score > $1.score }

        let familiarCap = max(1, request.count / 4)
        var selected: [Candidate] = []
        var titles = Set<String>()
        var artistCounts: [String: Int] = [:]
        var familiar = 0
        var lastArtist = request.previousArtist.lowercased()
        var lastAlbum = ""

        for entry in scored {
            guard selected.count < request.count else { break }
            let song = entry.candidate.song
            let artist = song.primaryArtist.lowercased()
            let album = song.album.lowercased()
            if !artist.isEmpty, artist == lastArtist { continue }
            if !album.isEmpty, album == lastAlbum { continue }
            if artistCounts[artist, default: 0] >= request.maxPerArtist { continue }
            let isFamiliar = taste.heard[song.id] != nil
            if isFamiliar, familiar >= familiarCap { continue }
            guard titles.insert(song.title.lowercased() + "|" + artist).inserted else { continue }
            selected.append(entry.candidate)
            artistCounts[artist, default: 0] += 1
            if isFamiliar { familiar += 1 }
            lastArtist = artist
            lastAlbum = album
        }
        return selected
    }
}