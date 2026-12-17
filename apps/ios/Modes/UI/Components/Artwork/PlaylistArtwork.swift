import SwiftUI

struct PlaylistArtwork: View {
    let urls: [URL?]
    var radius: CGFloat = MusicLayout.artworkRadius

    var body: some View {
        let distinct = Array(NSOrderedSet(array: urls.compactMap { $0 }).array.compactMap { $0 as? URL }.prefix(4))
        Group {
            if distinct.count >= 4 {
                Grid(horizontalSpacing: 0, verticalSpacing: 0) {
                    GridRow { Artwork(url: distinct[0], radius: 0); Artwork(url: distinct[1], radius: 0) }
                    GridRow { Artwork(url: distinct[2], radius: 0); Artwork(url: distinct[3], radius: 0) }
                }
            } else if let first = distinct.first {
                Artwork(url: first, radius: 0)
            } else {
                Color(.secondarySystemFill)
                    .overlay { Image(systemName: "music.note.list").font(.title3).foregroundStyle(.tertiary) }
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .clipShape(.rect(cornerRadius: radius, style: .continuous))
    }
}
