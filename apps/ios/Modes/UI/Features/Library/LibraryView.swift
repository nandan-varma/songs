import ModesCore
import SwiftUI

struct LibraryView: View {
    @Environment(AppModel.self) private var model
    private static let recentPreview = 12

    var body: some View {
        RootStack {
            List {
                NavigationRow(title: "Playlists", systemImage: "music.note.list", value: LibraryRoute.playlists)
                NavigationRow(title: "Favorites", systemImage: "heart", value: LibraryRoute.favorites)
                let recents = model.recentItems
                if recents.isEmpty {
                    ContentUnavailableView("Nothing Played Yet", systemImage: "clock",
                                           description: Text("Songs you play show up here."))
                        .listRowBackground(Color.clear).listRowSeparator(.hidden)
                } else {
                    SectionHeading(title: "Recently Played",
                                   destination: recents.count > Self.recentPreview ? LibraryRoute.recents : nil)
                        .listRowSeparator(.hidden)
                    let context = recents.map { SongReference.library($0) }
                    ForEach(recents.prefix(Self.recentPreview)) { item in
                        SongRow(source: .library(item), context: context)
                    }
                }
            }
            .musicListStyle()
            .navigationTitle("Library")
            .navigationSubtitle(subtitle)
        }
    }
}

private extension LibraryView {
    var subtitle: String {
        let favorites = model.favoriteItems.count, playlists = model.playlists.count
        return [favorites == 1 ? "1 favorite" : "\(favorites) favorites",
                playlists == 1 ? "1 playlist" : "\(playlists) playlists"].joined(separator: " · ")
    }
}

struct FavoritesView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let items = model.favoriteItems
        Group {
            if items.isEmpty {
                ContentUnavailableView("No Favorites Yet", systemImage: "heart",
                                       description: Text("Tap the heart in the player, or swipe a song to favorite it."))
            } else {
                let context = items.map { SongReference.library($0) }
                List {
                    PlayShuffleButtons(context: context)
                        .padding(.vertical, 12)
                        .listRowInsets(EdgeInsets(top: 0, leading: MusicLayout.pageInset, bottom: 0, trailing: MusicLayout.pageInset))
                        .listRowBackground(Color.clear)
                        .listRowSeparator(.hidden)
                    ForEach(items) { SongRow(source: .library($0), context: context) }
                    CollectionFooter(text: CollectionFooter.songs(items.count))
                }
                .musicListStyle()
            }
        }
        .navigationTitle("Favorites")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct RecentsView: View {
    @Environment(AppModel.self) private var model
    @State private var confirmClear = false

    var body: some View {
        let items = model.recentItems
        Group {
            if items.isEmpty {
                ContentUnavailableView("Nothing Played Yet", systemImage: "clock",
                                       description: Text("Songs you play show up here."))
            } else {
                let context = items.map { SongReference.library($0) }
                List { ForEach(items) { SongRow(source: .library($0), context: context) } }
                    .musicListStyle()
            }
        }
        .navigationTitle("Recently Played")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if !items.isEmpty {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Clear", systemImage: "trash") { confirmClear = true }
                }
            }
        }
        .confirmationDialog("Clear recently played?", isPresented: $confirmClear, titleVisibility: .visible) {
            Button("Clear Recently Played", role: .destructive) { model.clearRecents() }
        }
    }
}
