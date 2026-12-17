import ModesCore
import SwiftUI

struct LocalPlaylistView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let playlistID: UUID

    @State private var renaming = false
    @State private var draftName = ""
    @State private var confirmDelete = false
    @State private var showTitle = false

    private var playlist: LocalPlaylist? { model.playlists.first { $0.id == playlistID } }

    var body: some View {
        Group {
            if let playlist {
                let context = playlist.songs.map { SongReference.library($0) }
                List {
                    CollectionHeader(title: playlist.name, meta: playlist.songs.isEmpty ? "" : CollectionFooter.songs(playlist.songs.count),
                                     context: context) {
                        PlaylistArtwork(urls: playlist.songs.map(\.imageURL), radius: 0)
                    }
                    if playlist.songs.isEmpty {
                        ContentUnavailableView("No Songs Yet", systemImage: "music.note.list",
                                               description: Text("Add songs from any song’s ⋯ menu."))
                            .listRowBackground(Color.clear).listRowSeparator(.hidden)
                    } else {
                        ForEach(playlist.songs) { item in
                            SongRow(source: .library(item), context: context)
                                .swipeActions(edge: .trailing) {
                                    Button("Remove", systemImage: "minus.circle", role: .destructive) {
                                        model.removeFromPlaylist(item.id, playlistID: playlistID)
                                    }
                                }
                        }
                    }
                }
                .musicListStyle()
                .collectionTitle(playlist.name, visible: $showTitle)
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Menu("Playlist options", systemImage: "ellipsis") {
                            Button("Rename", systemImage: "pencil") {
                                draftName = playlist.name
                                renaming = true
                            }
                            Button("Delete Playlist", systemImage: "trash", role: .destructive) { confirmDelete = true }
                        }
                    }
                }
                .alert("Rename Playlist", isPresented: $renaming) {
                    TextField("Name", text: $draftName)
                    Button("Save") { model.renamePlaylist(playlistID, to: draftName) }
                    Button("Cancel", role: .cancel) {}
                }
                .confirmationDialog("Delete this playlist?", isPresented: $confirmDelete, titleVisibility: .visible) {
                    Button("Delete Playlist", role: .destructive) { model.deletePlaylist(playlistID); dismiss() }
                }
            } else {
                ContentUnavailableView("Playlist Not Found", systemImage: "music.note.list")
            }
        }
        .navigationBarTitleDisplayMode(.inline)
    }
}
