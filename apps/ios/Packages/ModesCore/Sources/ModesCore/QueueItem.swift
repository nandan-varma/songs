import Foundation

public struct QueueItem: Identifiable, Hashable, Sendable {
    public var song: SongFeatures
    public var source: String?
    public var id: String { song.id }

    public init(song: SongFeatures, source: String? = nil) {
        self.song = song; self.source = source
    }
}