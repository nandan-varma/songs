import AVFoundation
import ModesCore
import Observation
import UIKit

@MainActor @Observable
final class AppModel {
    var taste = Taste()
    var settings = AppSettings() {
        didSet {
            if settings.wifiQuality != oldValue.wifiQuality || settings.cellularQuality != oldValue.cellularQuality
                || settings.dataSaver != oldValue.dataSaver || settings.allowExplicit != oldValue.allowExplicit {
                deliveryChanged()
            } else if settings.languages != oldValue.languages || settings.autoplay != oldValue.autoplay {
                dropRecommendations()
            }
            scheduleSave()
        }
    }

    var current: QueueItem?
    var upNext: [QueueItem] = []

    var history: [QueueItem] = []
    var currentArt: UIImage? {
        didSet {
            artPalette = currentArt?.gridColors() ?? []
            if let currentArt, current != nil { nowPlaying.setArtwork(currentArt) }
        }
    }

    var artPalette: [UIColor] = []
    var isPlaying = false
    var progress = 0.0
    var duration = 0.0
    var loading = false
    var currentHasLyrics = false
    var currentBitrate: Int?

    var hasSession = false

    var lastMoveForward = true
    var toast: String?

    var library = LibraryState() {
        didSet { if library.favorites != oldValue.favorites { refreshLiked() } }
    }
    var playlists: [LocalPlaylist] = []
    var recentSearches = RecentSearches()
    var favoriteItems: [LibraryItem] { library.favorites }
    var recentItems: [LibraryItem] { library.recents }

    var homeSlate: [QueueItem] = []
    var homeReady = false
    var homeFailed = false
    var listening = ListeningStats()
    var homeVersion = 0

    @ObservationIgnored let player = AVPlayer()
    @ObservationIgnored let nowPlaying = NowPlaying()
    @ObservationIgnored let undoStack = UndoStack()
    @ObservationIgnored let network = NetworkMonitor()
    @ObservationIgnored let encoder: SongEncoder
    @ObservationIgnored let engine: RecommendationEngine
    @ObservationIgnored var lastSong: SongFeatures?
    @ObservationIgnored var playback = PlaybackLedger()
    @ObservationIgnored var listenerQueue = ListenerQueue()
    @ObservationIgnored var forward: [QueueItem] = []
    @ObservationIgnored lazy var sleep = SleepTimerController(
        setVolume: { [weak self] v in self?.player.volume = v },
        onFire: { [weak self] in self?.sleepTimerFired() })

    @ObservationIgnored var rankingRevision = 0
    @ObservationIgnored var tasteRevision = 0
    @ObservationIgnored var homeCachedTaste = -1
    @ObservationIgnored var queueTask: Task<Bool, Never>?
    @ObservationIgnored var homeTask: Task<Void, Never>?
    @ObservationIgnored var saveTask: Task<Void, Never>?
    @ObservationIgnored var toastTask: Task<Void, Never>?
    @ObservationIgnored var artTask: Task<Void, Never>?
    @ObservationIgnored var persistenceBlocked = false

    @ObservationIgnored var poolAt = Date.distantPast
    @ObservationIgnored var recentStarts: [String] = []
    @ObservationIgnored var currentAutoplay = false
    @ObservationIgnored var retrievalRevision = 0
    @ObservationIgnored var playRequest = 0
    @ObservationIgnored var pruningSongCaches = false
    @ObservationIgnored var resolved: [String: Resolved] = [:] {
        didSet { if resolved.count > Self.songCacheLimit { pruneSongCaches() } }
    }
    @ObservationIgnored var resolvingIDs = Set<String>()
    @ObservationIgnored var unplayable = Set<String>()

    @ObservationIgnored var knownSongs: [String: SongFeatures] = [:] {
        didSet { if knownSongs.count > Self.songCacheLimit { pruneSongCaches() } }
    }
    @ObservationIgnored var displayCache: [String: SongDisplay] = [:]
    @ObservationIgnored var lyricsCache: [String: String] = [:]
    @ObservationIgnored var syncedCache: [String: SaavnAPI.SyncedLyrics] = [:]
    @ObservationIgnored var tally = ListeningTally()
    @ObservationIgnored var lastTick: Date?
    @ObservationIgnored var listeningSaveTask: Task<Void, Never>?
    @ObservationIgnored var listeningBlocked = false
    @ObservationIgnored var recentSearchesBlocked = false

    @ObservationIgnored var failures = 0
    @ObservationIgnored var streamFailures = 0
    @ObservationIgnored var sessionActive = false

    @ObservationIgnored var resumeFromQueue = false
    @ObservationIgnored var endToken: NSObjectProtocol?
    @ObservationIgnored var failToken: NSObjectProtocol?
    @ObservationIgnored var stallToken: NSObjectProtocol?
    @ObservationIgnored var statusObservation: NSKeyValueObservation?

    var onboarded: Bool { !settings.languages.isEmpty }
    var delivery: Delivery {
        Delivery(quality: StreamQuality.preference(wifi: settings.wifiQuality, cellular: settings.cellularQuality,
                                                   network: network.kind, dataSaver: settings.dataSaver),
                 allowExplicit: settings.allowExplicit,
                 smallArtwork: settings.dataSaver && network.kind == .cellular)
    }
    var undoAvailable: Bool { undoStack.isAvailable }
    var undoLabel: String? { undoStack.label }
    var sleepTimer: SleepTimer { sleep.kind }
    var sleepDeadline: Date? { sleep.deadline }

    init() {
        encoder = SongEncoder.bundled()
        engine = RecommendationEngine(encoder: encoder)
        loadState()
        loadListening()
        loadRecentSearches()
        AppLog.info("launch", "observations \(taste.learner.observations), heard \(taste.heard.count), "
            + "languages \(settings.languages), favorites \(library.favorites.count), paused \(settings.personalizationPaused)")
        network.onChange = { [weak self] in self?.deliveryChanged() }
        restoreLastSong()
        configureSession()
        player.automaticallyWaitsToMinimizeStalling = true
        player.addPeriodicTimeObserver(forInterval: CMTime(seconds: 0.5, preferredTimescale: 600), queue: .main) { [weak self] time in
            MainActor.assumeIsolated { self?.tick(time) }
        }
        observeSystem()
        nowPlaying.install(.init(
            play: { [weak self] in self?.setPlaying(true) },
            pause: { [weak self] in self?.setPlaying(false) },
            toggle: { [weak self] in self?.togglePlay() },
            next: { [weak self] in self?.skip() },
            previous: { [weak self] in self?.previous() },
            seek: { [weak self] t in self?.seek(toSeconds: t) },
            like: { [weak self] in self?.feedback(.favorite) }))
    }

    func deliveryChanged() {
        resolved.removeAll()
        retrievalRevision += 1
        poolAt = .distantPast
        Task { await engine.clear() }
        dropRecommendations()
    }

    func dropRecommendations() {
        upNext = listenerQueue.combining([], excluding: current?.id)
        invalidateRanking()
        if current != nil, settings.autoplay { Task { await rebuildUpNext() } }
    }

    private func restoreLastSong() {
        guard settings.resumeOnLaunch, let song = lastSong else { return }
        let item = QueueItem(song: song)
        current = item
        hasSession = true
        loadArt(for: item)
    }

    private func tick(_ time: CMTime) {
        progress = max(0, time.seconds)
        if duration <= 0, let d = player.currentItem?.duration.seconds, d.isFinite, d > 0 {
            duration = d; syncNowPlaying()
        }

        let now = Date()
        if player.timeControlStatus == .playing, player.currentItem != nil, !playback.closed {
            playback.markStarted()
            if let lastTick { tally.advance(by: now.timeIntervalSince(lastTick)) }
            lastTick = now
        } else { lastTick = nil }
        let playing = player.timeControlStatus != .paused
        if playing != isPlaying, player.currentItem != nil { isPlaying = playing; syncNowPlaying() }
    }
}
