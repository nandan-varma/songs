import Foundation
import Testing
@testable import ModesCore

struct FavoriteActionTests {
    private let item = LibraryItem(id: "song", title: "Song", artist: "Artist")
    private let song = SongFeatures(id: "song", title: "Song", artist: "Artist")

    @Test func heardFavoriteUpdatesLibraryAndLearns() {
        var library = LibraryState(), taste = Taste()
        #expect(FavoriteAction.set(true, item: item, song: song, heard: true, encoder: TestEncoder.encoder, library: &library, taste: &taste))
        #expect(library.isFavorite("song"))
        #expect(taste.learner.observations == 1)
        #expect(taste.songs["song"] != nil)
        #expect(!FavoriteAction.set(true, item: item, song: song, heard: true, encoder: TestEncoder.encoder, library: &library, taste: &taste))
    }

    @Test func listFavoriteRemembersTheSongWithoutTraining() {
        var library = LibraryState(), taste = Taste()
        FavoriteAction.set(true, item: item, song: song, heard: false, encoder: TestEncoder.encoder, library: &library, taste: &taste)
        #expect(library.isFavorite("song"))
        #expect(taste.learner.observations == 0)
        #expect(taste.songs["song"] != nil)
    }

    @Test func pausedFavoriteDoesNotTrain() {
        var library = LibraryState(), taste = Taste()
        FavoriteAction.set(true, item: item, song: song, heard: true, encoder: TestEncoder.encoder, library: &library,
                           taste: &taste, learning: false)
        #expect(library.isFavorite("song"))
        #expect(taste.learner.observations == 0)
    }

    @Test func unfavoriteRemovesFromLibrary() {
        var library = LibraryState(), taste = Taste()
        FavoriteAction.set(true, item: item, song: song, heard: true, encoder: TestEncoder.encoder, library: &library, taste: &taste)
        #expect(FavoriteAction.set(false, item: item, song: nil, heard: false, encoder: TestEncoder.encoder, library: &library, taste: &taste))
        #expect(!library.isFavorite("song"))
    }
}