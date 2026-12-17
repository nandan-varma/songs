import ModesCore
import SwiftUI

struct PlaylistsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.zoomNamespace) private var zoom
    @State private var creating = false
    @State private var name = ""
    @State private var pendingDelete: LocalPlaylist?

    var body: some View {
        List {
            Button { creating = true } label: {
                HStack(spacing: MusicLayout.rowSpacing) {
                    RoundedRectangle(cornerRadius: MusicLayout.artworkRadius, style: .continuous)
                        .fill(Color(.secondarySystemFill))
                        .frame(width: MusicLayout.rowArtwork, height: MusicLayout.rowArtwork)
                        .overlay { Image(systemName: "plus").font(.title3.weight(.medium)).foregroundStyle(.tint) }
                    Text("New Playlist…").font(.rowTitle).foregroundStyle(.tint)
                    Spacer(minLength: 0)
                }
                .padding(.vertical, MusicLayout.rowPadding)
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .musicRow()

            ForEach(model.playlists) { playlist in
                let route = LibraryRoute.playlist(playlist.id)
                NavigationLink(value: route) {
                    HStack(spacing: MusicLayout.rowSpacing) {
                        PlaylistArtwork(urls: playlist.songs.map(\.imageURL))
                            .frame(width: MusicLayout.rowArtwork, height: MusicLayout.rowArtwork)
                            .zoomSource(route, in: zoom)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(playlist.name).font(.rowTitle).lineLimit(1)
                            Text(CollectionFooter.songs(playlist.songs.count)).font(.rowSubtitle).foregroundStyle(.secondary)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, MusicLayout.rowPadding)
                }
                .navigationLinkIndicatorVisibility(.hidden)
                .musicRow()
                .swipeActions {
                    Button("Delete", systemImage: "trash", role: .destructive) { pendingDelete = playlist }
                }
                .contextMenu {
                    Button("Delete Playlist", systemImage: "trash", role: .destructive) { pendingDelete = playlist }
                }
            }
        }
        .musicListStyle()
        .navigationTitle("Playlists")
        .navigationBarTitleDisplayMode(.inline)
        .alert("New Playlist", isPresented: $creating) {
            TextField("Name", text: $name)
            Button("Create") { model.createPlaylist(named: name); name = "" }
            Button("Cancel", role: .cancel) { name = "" }
        }
        .confirmationDialog("Delete this playlist?", isPresented: Binding(
            get: { pendingDelete != nil },
            set: { if !$0 { pendingDelete = nil } }
        ), titleVisibility: .visible) {
            Button("Delete Playlist", role: .destructive) {
                if let playlist = pendingDelete { model.deletePlaylist(playlist.id) }
                pendingDelete = nil
            }
        } message: {
            Text(pendingDelete.map { "“\($0.name)” will be removed from your library." } ?? "")
        }
    }
}
