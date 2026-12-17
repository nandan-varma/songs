import ModesCore
import SwiftUI

struct SearchView: View {
    @Environment(AppModel.self) private var model
    @State private var query = ""
    @State private var scope = SearchScope.all
    @State private var settled: String?
    @State private var overview = OverviewSearch()
    @State private var attempt = 0

    var body: some View {
        RootStack {
            content
                .navigationTitle("Search")
                .navigationSubtitle(subtitle)
                .searchScopes($scope, activation: .onTextEntry) {
                    ForEach(SearchScope.allCases, id: \.self) { Text($0.title).tag($0) }
                }
                .searchSuggestions { recents }
                .onSubmit(of: .search) { model.rememberSearch(query) }
                .task(id: query) {
                    guard let text = SearchQuery.normalized(query) else { settled = nil; return }
                    guard text != settled else { return }
                    do { try await Task.sleep(for: .milliseconds(200)) } catch { return }
                    settled = text
                }
                .task(id: "\(settled ?? "")|\(scope)|\(model.delivery)|\(attempt)") {
                    guard scope == .all, let settled else { return }
                    await overview.reload(settled, delivery: model.delivery)
                }
        }
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Songs, albums, artists")
    }

    private var subtitle: String {
        (["Trending"] + model.settings.languages.map(\.capitalized)).joined(separator: " · ")
    }

    @ViewBuilder private var content: some View {
        if let settled {
            if scope == .all { overviewContent(settled) } else { SearchResultsList(scope: scope, query: settled) }
        } else {
            SearchBrowseView()
        }
    }

    @ViewBuilder private func overviewContent(_ text: String) -> some View {
        if let found = overview.overview {
            if found.results.isEmpty, overview.loadedQuery == text, !overview.loading {
                ContentUnavailableView.search(text: text)
            } else {
                OverviewList(overview: found, query: overview.loadedQuery)
            }
        } else if overview.failed {
            LoadFailedView { attempt += 1 }
        } else {
            List { SkeletonRows() }.musicListStyle()
        }
    }

    @ViewBuilder private var recents: some View {
        if SearchQuery.normalized(query) == nil, !model.recentSearches.terms.isEmpty {
            Section {
                ForEach(model.recentSearches.terms, id: \.self) { term in
                    Label(term, systemImage: "clock").searchCompletion(term)
                }
            } header: {
                HStack {
                    Text("Recently Searched")
                    Spacer()
                    Button("Clear") { model.clearRecentSearches() }.font(.subheadline)
                }
            }
        }
    }
}

private struct OverviewList: View {
    let overview: SaavnAPI.SearchOverview
    let query: String

    var body: some View {
        let results = overview.results
        let context = results.songs.map { SongReference.hit($0) }
        List {
            if let top = overview.top {
                SectionHeading(title: "Top Result").listRowSeparator(.hidden)
                TopResultRow(top: top, songs: results.songs, context: context)
            }
            if !results.songs.isEmpty {
                heading("Songs", .songs, results.songs.count)
                ForEach(results.songs) { SongRow(source: .hit($0), context: context) }
            }
            if !results.artists.isEmpty {
                heading("Artists", .artists, results.artists.count)
                ForEach(results.artists) { artist in
                    CollectionRow(route: .artist(artist.id), imageURL: artist.image, title: artist.name,
                                  subtitle: artist.roles.first?.capitalized ?? "Artist", round: true)
                }
            }
            if !results.albums.isEmpty {
                heading("Albums", .albums, results.albums.count)
                ForEach(results.albums) { album in
                    CollectionRow(route: .album(album.id), imageURL: album.image, title: album.name, subtitle: album.byline)
                }
            }
            if !results.playlists.isEmpty {
                heading("Playlists", .playlists, results.playlists.count)
                ForEach(results.playlists) { playlist in
                    CollectionRow(route: .playlist(playlist.id), imageURL: playlist.image, title: playlist.name,
                                  subtitle: playlist.subtitle ?? "")
                }
            }
        }
        .musicListStyle()
    }

    private func heading(_ title: String, _ scope: SearchScope, _ count: Int) -> some View {
        SectionHeading(title: title, destination: count >= SaavnAPI.overviewLimit ? SearchRoute(scope: scope, query: query) : nil)
            .listRowSeparator(.hidden)
    }
}

private struct TopResultRow: View {
    let top: SaavnAPI.TopResult
    let songs: [SaavnAPI.Hit]
    let context: [SongReference]

    var body: some View {
        if top.kind == .song, let hit = songs.first(where: { $0.song.id == top.id }) {
            SongRow(source: .hit(hit), context: context)
        } else if let route {
            CollectionRow(route: route, imageURL: top.image, title: top.name,
                          subtitle: [top.kind.rawValue.capitalized, top.subtitle].compactMap { $0 }.filter { !$0.isEmpty }
                              .joined(separator: " · "),
                          round: top.kind == .artist)
        }
    }

    private var route: MusicRoute? {
        switch top.kind {
        case .album: .album(top.id)
        case .artist: .artist(top.id)
        case .playlist: .playlist(top.id)
        case .song: nil
        }
    }
}
