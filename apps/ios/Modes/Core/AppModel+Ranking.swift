import Foundation
import ModesCore

extension AppModel {
    static let wideRefreshInterval: TimeInterval = 300
    static let upNextLength = 6
    static let songCacheLimit = 6_000

    func invalidateRanking() {
        tasteChanged()
        queueTask?.cancel()
        homeTask?.cancel()
    }

    func tasteChanged() {
        rankingRevision += 1
        tasteRevision += 1
        homeCachedTaste = -1
        homeVersion += 1
    }

    var favoriteIDs: Set<String> { Set(library.favorites.map(\.id)) }

    private func request(count: Int, excluded: Set<String>, previousArtist: String = "") -> RankRequest {
        RankRequest(count: count, excluded: excluded.union(unplayable), languages: Set(settings.languages),
                    favorites: favoriteIDs, previousArtist: previousArtist)
    }

    @discardableResult
    func gather(around current: String?) async -> Bool {
        let empty = await engine.isEmpty
        let wide = empty || Date().timeIntervalSince(poolAt) > Self.wideRefreshInterval
        var context: [String] = []
        if let current, !(await engine.hasSeed(current)) { context.append(current) }
        guard wide || !context.isEmpty else { return true }

        var background: [String] = []
        var artists: [String] = []
        if wide {
            poolAt = .now
            let favorites = library.favorites.map(\.id).shuffled().prefix(5)
            for id in Array(taste.finished.suffix(5).reversed()) + favorites where !context.contains(id) && !background.contains(id) {
                background.append(id)
            }
            artists = taste.favoriteArtists(limit: 3).map(\.id)
        }
        let delivery = delivery, revision = retrievalRevision
        let languages = Array(settings.languages.prefix(3))
        let coldStart = wide && taste.learner.observations < 20
        async let batch = recommend(songs: context + background, artists: artists, delivery: delivery)
        async let trending = coldStart ? fetchTrending(languages, delivery: delivery) : nil
        let (found, popular) = await (batch, trending)
        guard revision == retrievalRevision else { return true }

        var seeded: [(seed: String, songs: [SongFeatures])] = []
        var batches: [(songs: [SongFeatures], source: String)] = []
        if let found {
            for seed in context { if let hits = found.songs[seed] { seeded.append((seed, adopt(hits))) } }
            batches.append((adopt(background.flatMap { found.songs[$0] ?? [] }), "similar"))
            batches.append((adopt(artists.flatMap { found.artists[$0] ?? [] }), "artist"))
        }
        if let popular { batches.append((adopt(popular), "trending")) }
        await engine.apply(seeded: seeded, batches: batches)
        let reached = found != nil || popular != nil
        if wide {
            if reached { await hop() } else { poolAt = .distantPast }
        }
        let stillEmpty = await engine.isEmpty
        homeFailed = !reached && stillEmpty
        AppLog.info("ranking", "gathered", ["context": context.count, "background": background.count,
                                            "artists": artists.count, "reached": reached ? 1 : 0])
        return reached
    }

    private func hop() async {
        let revision = retrievalRevision
        let best = await engine.rank(taste: taste, request: request(count: 3, excluded: Set(recentStarts)))
            .filter { taste.heard[$0.id] == nil }.map(\.id)
        guard !best.isEmpty, let found = await recommend(songs: best, artists: [], delivery: delivery),
              revision == retrievalRevision else { return }
        await engine.apply(seeded: [], batches: [(adopt(best.flatMap { found.songs[$0] ?? [] }), "hop")])
    }

    private func recommend(songs: [String], artists: [String], delivery: Delivery) async -> SaavnAPI.Recommendations? {
        guard !songs.isEmpty || !artists.isEmpty else { return nil }
        do { return try await SaavnAPI.recommend(songs: songs, artists: artists, delivery: delivery) }
        catch { AppLog.error("network", "recommend failed: \(error)"); return nil }
    }

    private func fetchTrending(_ languages: [String], delivery: Delivery) async -> [SaavnAPI.Hit]? {
        await withTaskGroup(of: [SaavnAPI.Hit]?.self) { group in
            for language in languages { group.addTask { try? await SaavnAPI.trending(language: language, delivery: delivery) } }
            var hits: [SaavnAPI.Hit]?
            for await result in group { if let result { hits = (hits ?? []) + result } }
            return hits
        }
    }

    private func adopt(_ hits: [SaavnAPI.Hit]) -> [SongFeatures] {
        hits.compactMap { hit in
            guard !unplayable.contains(hit.id) else { return nil }
            knownSongs[hit.id] = hit.song
            resolved[hit.id] = hit.resolved
            return hit.song
        }
    }

    func pruneSongCaches() {
        guard !pruningSongCaches else { return }
        pruningSongCaches = true
        defer { pruningSongCaches = false }
        let keep = Set((upNext + homeSlate + history + listenerQueue.items + listenerQueue.appended + [current].compactMap { $0 }).map(\.id))
        resolved = resolved.filter { keep.contains($0.key) }
        knownSongs = knownSongs.filter { keep.contains($0.key) }
        AppLog.info("ranking", "pruned song caches to \(resolved.count)")
    }

    private func queueItem(_ candidate: Candidate) -> QueueItem { QueueItem(song: candidate.song, source: candidate.source) }

    func loadHomeSlate() async {
        guard homeCachedTaste != tasteRevision else { return }
        let revision = tasteRevision
        homeTask?.cancel()
        let work = Task { [weak self] in
            guard let self else { return }
            await self.gather(around: nil)
            let items = await self.engine.rank(taste: self.taste, request: self.request(count: 20, excluded: []))
            guard !Task.isCancelled, self.tasteRevision == revision else { return }
            self.homeCachedTaste = revision
            self.homeSlate = items.map { self.queueItem($0) }
            self.homeReady = true
            AppLog.info("ranking", "slate", Dictionary(grouping: items, by: \.source).mapValues(\.count))
            for item in self.homeSlate { self.warmArt(for: item) }
        }
        homeTask = work
        await work.value
    }

    func refreshHome() async {
        homeCachedTaste = -1
        poolAt = .distantPast
        await loadHomeSlate()
    }

    @discardableResult
    func rebuildUpNext() async -> Bool {
        queueTask?.cancel()
        guard settings.autoplay else {
            upNext = listenerQueue.combining([], excluding: current?.id)
            return true
        }
        let pinned = listenerQueue.items + listenerQueue.appended
        let excluded = Set(pinned.map(\.id) + history.map(\.id) + recentStarts + [current].compactMap { $0?.id })
        let previousArtist = (listenerQueue.items.last ?? current)?.song.artist ?? ""
        let rankRequest = request(count: max(0, Self.upNextLength - pinned.count), excluded: excluded, previousArtist: previousArtist)
        let revision = rankingRevision, queueRevision = listenerQueue.revision
        var work = Task { [weak self] () -> Bool in
            guard let self else { return false }
            let items = await self.engine.rank(taste: self.taste, request: rankRequest)
            guard !Task.isCancelled, self.rankingRevision == revision, self.listenerQueue.revision == queueRevision else { return false }
            self.upNext = self.listenerQueue.combining(items.map { self.queueItem($0) }, excluding: self.current?.id)
            self.prefetch()
            return true
        }
        queueTask = work
        var committed = await work.value
        while let latest = queueTask, latest != work {
            work = latest
            committed = await latest.value
        }
        return committed
    }

    func fillUpNext() async -> Bool {
        for _ in 0..<3 where await rebuildUpNext() { return true }
        return false
    }
}