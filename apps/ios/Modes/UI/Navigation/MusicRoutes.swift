import ModesCore
import SwiftUI

enum MusicRoute: Hashable {
    case album(String)
    case playlist(String)
    case artist(String)
    case chart(String)
}

enum LibraryRoute: Hashable {
    case favorites, recents, playlists
    case playlist(UUID)
}

struct SearchRoute: Hashable {
    let scope: SearchScope
    let query: String
}

private struct MusicRoutes: ViewModifier {
    @Environment(\.zoomNamespace) private var zoom

    func body(content: Content) -> some View {
        content
            .navigationDestination(for: MusicRoute.self) { CollectionView(route: $0).zoomDestination($0, in: zoom) }
            .navigationDestination(for: LibraryRoute.self) { route in
                switch route {
                case .favorites: FavoritesView()
                case .recents: RecentsView()
                case .playlists: PlaylistsView()
                case .playlist(let id): LocalPlaylistView(playlistID: id).zoomDestination(route, in: zoom)
                }
            }
            .navigationDestination(for: SearchRoute.self) {
                SearchResultsList(scope: $0.scope, query: $0.query)
                    .navigationTitle($0.scope.title)
                    .navigationBarTitleDisplayMode(.inline)
            }
    }
}

extension View {
    func musicRoutes() -> some View { modifier(MusicRoutes()) }
}

struct RootStack<Content: View>: View {
    @Namespace private var zoom
    @State private var settings = false
    @ViewBuilder var content: Content

    var body: some View {
        NavigationStack {
            content
                .toolbarTitleDisplayMode(.inlineLarge)
                .toolbar { SettingsToolbar(presented: $settings, namespace: zoom) }
                .settingsSheet($settings, namespace: zoom)
                .musicRoutes()
        }
        .environment(\.zoomNamespace, zoom)
    }
}
