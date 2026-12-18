import Foundation
import ModesCore

extension AppModel {
    func syncedLyrics(for item: QueueItem) async -> SaavnAPI.SyncedLyrics? {
        if let cached = syncedCache[item.id] { return cached }
        let display = display(item)
        guard let found = try? await SaavnAPI.syncedLyrics(title: display.title, artist: display.compactArtist,
                                                          duration: item.song.duration), !found.lines.isEmpty else { return nil }
        syncedCache[item.id] = found
        return found
    }
}
