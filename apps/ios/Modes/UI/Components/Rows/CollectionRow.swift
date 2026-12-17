import SwiftUI

struct CollectionRow: View {
    @Environment(\.zoomNamespace) private var zoom
    let route: MusicRoute
    let imageURL: URL?
    let title: String
    var subtitle = ""
    var round = false

    var body: some View {
        NavigationLink(value: route) {
            HStack(spacing: MusicLayout.rowSpacing) {
                Artwork(url: imageURL, radius: round ? MusicLayout.rowArtwork / 2 : MusicLayout.artworkRadius)
                    .frame(width: MusicLayout.rowArtwork, height: MusicLayout.rowArtwork)
                    .zoomSource(route, in: zoom)
                VStack(alignment: .leading, spacing: 2) {
                    Text(title).font(.rowTitle).lineLimit(1)
                    if !subtitle.isEmpty {
                        Text(subtitle).font(.rowSubtitle).foregroundStyle(.secondary).lineLimit(1)
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(.vertical, MusicLayout.rowPadding)
        }
        .navigationLinkIndicatorVisibility(.hidden)
        .musicRow()
    }
}

struct NavigationRow<Value: Hashable>: View {
    let title: String
    let systemImage: String
    let value: Value
    var count: Int?

    var body: some View {
        NavigationLink(value: value) {
            HStack(spacing: 14) {
                Image(systemName: systemImage).font(.title3).foregroundStyle(.tint).frame(width: 28)
                Text(title).font(.title3)
                Spacer(minLength: 0)
                if let count { Text(count, format: .number).foregroundStyle(.secondary) }
            }
            .padding(.vertical, 6)
        }
        .listRowInsets(EdgeInsets(top: 0, leading: MusicLayout.pageInset, bottom: 0, trailing: MusicLayout.pageInset))
        .listRowBackground(Color.clear)
        .listSectionSeparator(.hidden, edges: .top)
    }
}
