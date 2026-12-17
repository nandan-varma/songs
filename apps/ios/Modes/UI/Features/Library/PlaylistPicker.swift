import ModesCore
import SwiftUI

struct PlaylistPicker: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let source: SongReference

    @State private var creating = false
    @State private var name = ""

    var body: some View {
        NavigationStack {
            List {
                Button { creating = true } label: {
                    row(Color(.secondarySystemFill).overlay { Image(systemName: "plus").font(.title3.weight(.medium)).foregroundStyle(.tint) },
                        title: "New Playlist…", subtitle: nil).foregroundStyle(.tint)
                }
                ForEach(model.playlists) { playlist in
                    Button {
                        model.addToPlaylist(source, playlistID: playlist.id)
                        dismiss()
                    } label: {
                        row(PlaylistArtwork(urls: playlist.songs.map(\.imageURL), radius: 0),
                            title: playlist.name, subtitle: CollectionFooter.songs(playlist.songs.count))
                    }
                }
            }
            .musicListStyle()
            .navigationTitle("Add to Playlist")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel", role: .cancel) { dismiss() } } }
            .alert("New Playlist", isPresented: $creating) {
                TextField("Name", text: $name)
                Button("Create") {
                    let id = model.createPlaylist(named: name)
                    model.addToPlaylist(source, playlistID: id)
                    dismiss()
                }
                Button("Cancel", role: .cancel) {}
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func row(_ art: some View, title: String, subtitle: String?) -> some View {
        HStack(spacing: MusicLayout.rowSpacing) {
            art.frame(width: MusicLayout.rowArtwork, height: MusicLayout.rowArtwork)
                .clipShape(.rect(cornerRadius: MusicLayout.artworkRadius, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.rowTitle).lineLimit(1)
                if let subtitle { Text(subtitle).font(.rowSubtitle).foregroundStyle(.secondary) }
            }
            Spacer(minLength: 0)
        }
        .padding(.vertical, MusicLayout.rowPadding)
        .contentShape(.rect)
        .musicRow()
    }
}
