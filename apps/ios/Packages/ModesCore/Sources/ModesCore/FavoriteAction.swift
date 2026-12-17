import Foundation

public enum FavoriteAction {
    @discardableResult
    public static func set(_ favorite: Bool, item: LibraryItem, song: SongFeatures?, heard: Bool, encoder: SongEncoder,
                           library: inout LibraryState, taste: inout Taste, learning: Bool = true) -> Bool {
        guard library.isFavorite(item.id) != favorite else { return false }
        guard favorite else { library.removeFavorite(item.id); return true }
        library.addFavorite(item)
        if let song {
            if heard { taste.record(song, .favorite, encoder: encoder, learning: learning) } else { taste.remember(song) }
        }
        return true
    }
}