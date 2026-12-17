import ModesCore
import SwiftUI

private struct CollectionDetail {
    enum Kind { case album, playlist, artist, chart }

    let kind: Kind
    let title: String
    var subtitle = ""
    var meta = ""
    let imageURL: URL?
    let songs: [SaavnAPI.Hit]
    var albums: [SaavnAPI.Album] = []
}

struct CollectionView: View {
    @Environment(AppModel.self) private var model
    let route: MusicRoute

    @State private var detail: CollectionDetail?
    @State private var failed = false
    @State private var attempt = 0
    @State private var showTitle = false

    var body: some View {
        Group {
            if let detail {
                content(detail)
            } else if failed {
                LoadFailedView { attempt += 1 }
            } else {
                List { SkeletonRows() }.musicListStyle()
            }
        }
        .background { ArtworkBackdrop(url: detail?.imageURL) }
        .collectionTitle(detail?.title ?? "", visible: $showTitle)
        .task(id: "\(route)|\(model.delivery)|\(attempt)") { await load() }
    }

    private func content(_ detail: CollectionDetail) -> some View {
        let hits = detail.songs
        let context = hits.map { SongReference.hit($0) }
        return List {
            CollectionHeader(title: detail.title, subtitle: detail.subtitle, meta: detail.meta,
                             round: detail.kind == .artist, context: context) {
                Artwork(url: detail.imageURL, radius: 0)
            }
            if hits.isEmpty {
                Text("No playable songs here.").foregroundStyle(.secondary).musicRow().listRowSeparator(.hidden)
            } else {
                if detail.kind == .artist { SectionHeading(title: "Top Songs").listRowSeparator(.hidden) }
                ForEach(Array(hits.enumerated()), id: \.element.id) { index, hit in
                    SongRow(source: .hit(hit), context: context, style: detail.kind == .album ? .track(index + 1) : .artwork)
                }
            }
            if !detail.albums.isEmpty {
                SectionHeading(title: "Albums").listRowSeparator(.hidden)
                ForEach(detail.albums) { album in
                    CollectionRow(route: .album(album.id), imageURL: album.image, title: album.name, subtitle: album.byline)
                }
            }
            if detail.kind != .artist, !hits.isEmpty {
                CollectionFooter(text: CollectionFooter.songs(hits.count, seconds: hits.reduce(0) { $0 + $1.song.duration }))
            }
        }
        .musicListStyle()
    }

    private func load() async {
        failed = false
        do {
            let loaded: CollectionDetail
            switch route {
            case .album(let id):
                let album = try await SaavnAPI.album(id: id, delivery: model.delivery)
                loaded = CollectionDetail(kind: .album, title: album.name, subtitle: album.artist, meta: album.details,
                                          imageURL: album.image, songs: album.songs)
            case .playlist(let id):
                let playlist = try await SaavnAPI.playlist(id: id, delivery: model.delivery)
                loaded = CollectionDetail(kind: .playlist, title: playlist.name, meta: playlist.subtitle ?? "",
                                          imageURL: playlist.image, songs: playlist.songs)
            case .artist(let id):
                let artist = try await SaavnAPI.artist(id: id, delivery: model.delivery)
                loaded = CollectionDetail(kind: .artist, title: artist.name,
                                          meta: artist.roles.map(\.capitalized).joined(separator: " · "),
                                          imageURL: artist.image, songs: artist.songs, albums: artist.albums)
            case .chart(let id):
                let chart = try await SaavnAPI.chart(id: id, delivery: model.delivery)
                loaded = CollectionDetail(kind: .chart, title: chart.name, meta: "Chart", imageURL: chart.image, songs: chart.songs)
            }
            detail = loaded
            ImagePipeline.shared.prefetch(loaded.songs.compactMap(\.song.image) + loaded.albums.compactMap(\.image))
        } catch {
            guard !Task.isCancelled else { return }
            if detail == nil { failed = true }
        }
    }
}
