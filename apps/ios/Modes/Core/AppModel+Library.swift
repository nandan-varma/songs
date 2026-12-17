import Foundation
import ModesCore

enum Feedback: String {
    case suggestLess, favorite

    var title: String {
        switch self { case .suggestLess: "Suggest Less"; case .favorite: "Favorite" }
    }
}

extension AppModel {
    func feedback(_ f: Feedback) {
        guard let cur = current else { AppLog.info("feedback", "\(f.rawValue) ignored: nothing playing"); return }
        AppLog.info("feedback", "\(f.rawValue) on \(cur.song.title)")
        let removing = f == .favorite && library.isFavorite(cur.id)
        recordUndo(removing ? "Favorite" : f.title, rejected: f == .suggestLess ? cur : nil)
        switch f {
        case .favorite where removing:
            setFavorite(cur, false, heard: false)
            flash("Removed from Favorites"); log("unfavorite", song: cur.id)
        case .favorite:
            setFavorite(cur, true, heard: true)
            flash("Added to Favorites"); log("favorite", item: cur)
        case .suggestLess:
            learn(cur, .rejected)
            log("suggest_less", item: cur); flash("You’ll hear less like this")
            advance(.rejected)
        }
        scheduleSave()
    }

    func toggleSongFavorite(_ source: SongReference) {
        let item = songItem(for: source)
        if item.id == current?.id { feedback(.favorite); return }
        let favorite = !library.isFavorite(item.id)
        recordUndo("Favorite", rejected: nil)
        if setFavorite(item, favorite, heard: false) {
            flash(favorite ? "Added to Favorites" : "Removed from Favorites")
        }
    }

    @discardableResult
    private func setFavorite(_ item: QueueItem, _ favorite: Bool, heard: Bool) -> Bool {
        let changed = FavoriteAction.set(favorite, item: libraryItem(for: item), song: features(for: item), heard: heard,
                                         encoder: encoder, library: &library, taste: &taste,
                                         learning: !settings.personalizationPaused)
        guard changed else { return false }
        AppLog.info("library", "\(favorite ? "favorite" : "unfavorite") \(item.id)")
        tasteChanged()
        if current != nil { Task { await rebuildUpNext() } }
        scheduleSave()
        return true
    }

    func clearRecents() {
        library.clearRecents()
        AppLog.info("library", "cleared recents"); scheduleSave()
    }

    private func recordUndo(_ name: String, rejected: QueueItem?) {
        undoStack.push(UndoEntry(label: "Undo \(name)", taste: taste, favorites: library.favorites, rejected: rejected))
    }

    func undo() {
        guard let entry = undoStack.take() else { return }
        taste = entry.taste
        library.favorites = entry.favorites
        if let rejected = entry.rejected {
            listenerQueue.prepend(rejected)
            upNext = listenerQueue.combining(upNext, excluding: current?.id)
        }
        invalidateRanking()
        Task { await rebuildUpNext() }
        AppLog.info("undo", entry.label)
        flash("Undone"); scheduleSave()
    }

    func resetProfile() {
        let previous = taste
        taste = Taste()
        for item in library.favorites.reversed() {
            let song = previous.songs[item.id] ?? songItem(for: .library(item)).song
            taste.record(song, .favorite, encoder: encoder)
        }
        invalidateRanking()
        log("profile_reset")
        scheduleSave()
        if current != nil { Task { await rebuildUpNext() } }
    }

    func resetEverything() {
        stopPlayback()
        library = LibraryState()
        taste = Taste()
        homeSlate = []
        recentStarts = []
        retrievalRevision += 1
        poolAt = .distantPast
        Task { await engine.clear() }
        invalidateRanking()
        try? FileManager.default.removeItem(at: Self.eventsURL)
        saveNow()
    }

    func finishOnboarding(languages: [String]) {
        settings.languages = languages
    }
}