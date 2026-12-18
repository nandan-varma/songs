import AVFoundation
import ModesCore

extension AppModel {
    enum CloseReason { case completed, skipped, rejected, switched }

    func togglePlay() { setPlaying(!isPlaying) }

    func setPlaying(_ on: Bool) {
        if on {
            if player.currentItem == nil, let cur = current {
                if resumeFromQueue { resumeFromQueue = false; Task { await playHead() } } else { Task { await start(cur) } }
                return
            }
            activateSession()
            player.play()
        } else { player.pause(); tally.paused() }
        isPlaying = on
        syncNowPlaying()
    }

    func seek(to fraction: Double) { seek(toSeconds: duration * fraction) }

    func seek(toSeconds seconds: Double) {
        guard duration > 0 else { return }
        let t = min(max(0, seconds), duration)
        tally.seeked(from: progress, to: t)
        player.seek(to: CMTime(seconds: t, preferredTimescale: 600))
        progress = t
        syncNowPlaying()
    }

    func previous() {
        guard let cur = current else { return }
        if progress > 3 || history.isEmpty { seek(to: 0); return }
        let prev = history.removeLast()
        lastMoveForward = false
        if playback.closeOnce() { closeCurrent(.switched) }
        forward.append(cur)
        if forward.count > 30 { forward.removeFirst() }
        Task { await start(prev) }
    }

    func skip() { advance(.skipped) }

    func advance(_ reason: CloseReason) {
        lastMoveForward = true
        guard current != nil, !playback.closed else { AppLog.info("playback", "advance(\(reason)) ignored: already closed"); return }
        AppLog.info("playback", "advance \(reason) at \(Int(progress))s of \(Int(duration))s")
        playback.closeOnce()
        closeCurrent(reason)
        if let next = forward.popLast() {
            Task { await start(next) }
        } else {
            Task { await playHead() }
        }
    }

    func playHead() async {
        let g = playback.generation
        var reached = true, committed = true
        if upNext.isEmpty, settings.autoplay {
            for attempt in 0..<2 where upNext.isEmpty {
                if attempt > 0 { poolAt = .distantPast }
                reached = await gather(around: attempt == 0 ? current?.id ?? history.last?.id : nil)
                guard playback.isCurrent(g) else { return }
                committed = await fillUpNext()
                guard playback.isCurrent(g) else { return }
            }
        }
        if !settings.autoplay { upNext = listenerQueue.combining([], excluding: current?.id) }
        guard !upNext.isEmpty else {
            if settings.autoplay {
                giveUp(reason: !reached ? "Can’t reach the music server"
                    : committed ? "Nothing new to play right now" : "Couldn’t build Up Next — press play to try again")
            }
            else { finishQueue() }
            return
        }
        let pinned = Set((listenerQueue.items + listenerQueue.appended).map(\.id))
        let next = upNext.removeFirst()
        await start(next, autoplay: next.source != nil && !pinned.contains(next.id))
    }

    func start(_ item: QueueItem, picked: Bool = false, autoplay: Bool = false) async {
        listenerQueue.consume(id: item.id)
        let g = playback.begin()
        resumeFromQueue = false
        AppLog.info("playback", "start #\(g) \(item.song.title) — \(item.song.artist) [\(item.source ?? "chosen")]")
        currentAutoplay = autoplay
        recentStarts.removeAll { $0 == item.id }
        recentStarts.append(item.id)
        if recentStarts.count > 50 { recentStarts.removeFirst(recentStarts.count - 50) }
        hasSession = true
        removeItemObservers()
        player.pause(); player.replaceCurrentItem(with: nil)
        loading = true; current = item; currentHasLyrics = false; currentBitrate = nil; progress = 0; duration = 0; currentArt = nil; isPlaying = false
        loadArt(for: item)
        nowPlaying.begin(.init(title: displayTitle(item), artist: displayArtist(item),
                               album: display(item).context ?? item.song.album), duration: 0)
        refreshLiked()

        let audio: Resolved?
        do {
            if let known = resolved[item.id] { audio = known } else {
                AppLog.info("playback", "no prefetched url for \(item.song.title); resolving now")
                let revision = retrievalRevision
                let got = try await SaavnAPI.resolve(ids: [item.id], delivery: delivery)
                guard playback.isCurrent(g) else { return }
                guard revision == retrievalRevision else { await start(item, picked: picked, autoplay: autoplay); return }
                resolved.merge(got) { _, new in new }
                audio = got[item.id]
                if audio == nil { unplayable.insert(item.id) }
            }
        } catch {
            AppLog.error("network", "resolve failed for \(item.song.title): \(error)")
            guard playback.isCurrent(g) else { return }
            giveUp(reason: "Can’t reach the music server")
            return
        }
        guard playback.isCurrent(g) else { return }
        guard let audio else {
            AppLog.error("playback", "no audio for \(item.song.title); failure \(failures + 1)")
            failures += 1; loading = false; playback.markFailed()
            if failures >= 3 { giveUp(reason: "Couldn’t load songs — check your connection") } else { current = nil; await playHead() }
            return
        }
        failures = 0
        if picked { learn(item, .picked) }
        duration = audio.duration
        tally.begin(features(for: item), source: item.source, duration: audio.duration)
        currentHasLyrics = audio.hasLyrics
        currentBitrate = audio.bitrate
        recordRecent(item, resolved: audio)
        lastSong = features(for: item)
        AppLog.info("playback", "playing \(item.song.title) \(Int(audio.duration))s via \(audio.url.host ?? "?")")
        activateSession()
        let playerItem = AVPlayerItem(url: audio.url)
        observeItem(playerItem, generation: g)
        player.replaceCurrentItem(with: playerItem); player.play()
        isPlaying = true; loading = false
        syncNowPlaying()
        await gather(around: item.id)
        guard playback.isCurrent(g) else { return }
        await rebuildUpNext()
    }

    private func recordRecent(_ item: QueueItem, resolved audio: Resolved) {
        var entry = libraryItem(for: item)
        if entry.imageURL == nil { entry.imageURL = audio.image }
        library.recordPlay(entry)
        scheduleSave()
    }

    private func finishQueue() {
        removeItemObservers()
        player.pause(); player.replaceCurrentItem(with: nil)
        loading = false; isPlaying = false; resumeFromQueue = false
        syncNowPlaying()
    }

    func giveUp(reason: String) {
        AppLog.error("playback", "giving up: \(reason)")
        resumeFromQueue = playback.closed
        removeItemObservers()
        player.pause(); player.replaceCurrentItem(with: nil)
        loading = false; isPlaying = false; playback.markFailed(); failures = 0
        flash(reason)
    }

    func stopPlayback() {
        listenerQueue.clear()
        sleep.cancel(); undoStack.clear()
        playback.invalidate()
        player.pause(); player.replaceCurrentItem(with: nil)
        removeItemObservers(); nowPlaying.stop()
        isPlaying = false; current = nil; upNext = []; hasSession = false; loading = false; history = []; forward = []
    }

    func closeCurrent(_ reason: CloseReason) {
        guard let cur = current else { return }
        if reason != .rejected { undoStack.clear() }
        let id = cur.id
        let frac = duration > 0 ? min(1, progress / duration) : 0
        let heard = playback.wasHeard
        let record = tally.finish(Self.outcome(reason))
        if let record { listening.add(record); scheduleListeningSave() }
        switch reason {
        case .completed:
            learn(cur, .finished)
            log("completed", frac: 1, item: cur, record: record)
        case .skipped where heard:
            learn(cur, .skipped(seconds: progress, fraction: frac, autoplay: currentAutoplay))
            log(progress < Taste.earlySkipSeconds ? "skipped_early" : "skipped", frac: frac, item: cur, record: record)
        case .skipped: log("skipped_unheard", item: cur)
        case .rejected: break
        case .switched: log("switched_away", song: id, frac: frac, record: record)
        }
        if reason == .completed || reason == .skipped { history.append(cur); if history.count > 30 { history.removeFirst() } }
        tasteChanged()
        scheduleSave()
    }

    func learn(_ item: QueueItem, _ signal: PlaybackSignal) {
        taste.record(features(for: item), signal, encoder: encoder, learning: !settings.personalizationPaused)
    }

    func setSleepTimer(_ timer: SleepTimer) { sleep.set(timer) }

    func sleepTimerFired() {
        setPlaying(false)
        flash("Sleep timer ended")
    }

    func songEnded() {
        guard sleep.consumeEndOfSong() else { advance(.completed); return }
        guard current != nil, playback.closeOnce() else { return }
        closeCurrent(.completed)
        player.pause(); player.replaceCurrentItem(with: nil)
        isPlaying = false; syncNowPlaying()
        flash("Sleep timer ended")
    }
}
