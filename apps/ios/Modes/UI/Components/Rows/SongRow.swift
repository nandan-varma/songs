import ModesCore
import SwiftUI

struct SongRow: View {
    enum Leading { case artwork, track(Int) }

    @Environment(AppModel.self) private var model
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.dynamicTypeSize) private var typeSize
    @AppStorage(SongSwipePreference.enabled) private var swipesEnabled = true
    @AppStorage(SongSwipePreference.leading) private var leading = SongSwipeAction.favorite
    @AppStorage(SongSwipePreference.trailing) private var trailing = SongSwipeAction.playNext
    @AppStorage(SongSwipePreference.fullSwipe) private var fullSwipe = true
    @State private var actionTick = 0
    @State private var addingToPlaylist = false

    let source: SongReference
    var context: [SongReference] = []
    var style: Leading = .artwork
    var detail: String? = nil

    var body: some View {
        let item = model.songItem(for: source)
        let display = model.display(item)
        let isCurrent = model.current?.id == item.id
        HStack(spacing: 0) {
            Button { model.playSong(source, in: context) } label: {
                HStack(spacing: MusicLayout.rowSpacing) {
                    leadingView(item, isCurrent: isCurrent)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(display.title).font(.rowTitle)
                            .foregroundStyle(isCurrent ? AnyShapeStyle(.tint) : AnyShapeStyle(.primary))
                            .lineLimit(typeSize.isAccessibilitySize ? 3 : 1)
                        let line = subtitle(display)
                        if !line.isEmpty {
                            Text(line).font(.rowSubtitle).foregroundStyle(.secondary)
                                .lineLimit(typeSize.isAccessibilitySize ? 2 : 1)
                        }
                        if let detail {
                            Text(detail).font(.caption).foregroundStyle(.tertiary).lineLimit(2)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .padding(.vertical, MusicLayout.rowPadding)
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(isCurrent ? .isSelected : [])
            .accessibilityHint("Plays this song")

            Menu("Song options", systemImage: "ellipsis") { menuActions(for: item) }
                .labelStyle(.iconOnly)
                .font(.footnote.weight(.bold))
                .foregroundStyle(.primary)
                .frame(width: 36, height: 44)
                .contentShape(.rect)
                .accessibilityLabel("Options for \(display.title)")
        }
        .swipeActions(edge: layoutDirection == .leftToRight ? .leading : .trailing, allowsFullSwipe: fullSwipe) { swipeButton(leading, item: item) }
        .swipeActions(edge: layoutDirection == .leftToRight ? .trailing : .leading, allowsFullSwipe: fullSwipe) { swipeButton(trailing, item: item) }
        .contextMenu { menuActions(for: item) } preview: { SongPreview(url: model.artURL(item), display: display) }
        .sheet(isPresented: $addingToPlaylist) { PlaylistPicker(source: source) }
        .haptic(.selection, trigger: actionTick)
        .musicRow()
    }

    private func subtitle(_ display: SongDisplay) -> String {
        switch style {
        case .track: return display.compactArtist
        case .artwork:
            guard let context = display.context else { return display.compactArtist }
            return display.compactArtist.isEmpty ? context : display.compactArtist + " · " + context
        }
    }

    @ViewBuilder private func leadingView(_ item: QueueItem, isCurrent: Bool) -> some View {
        switch style {
        case .artwork:
            Artwork(url: model.artURL(item), radius: MusicLayout.artworkRadius)
                .frame(width: MusicLayout.rowArtwork, height: MusicLayout.rowArtwork)
                .overlay {
                    if isCurrent {
                        RoundedRectangle(cornerRadius: MusicLayout.artworkRadius, style: .continuous).fill(.black.opacity(0.45))
                        NowPlayingGlyph(playing: model.isPlaying).foregroundStyle(.white)
                    }
                }
        case .track(let number):
            Group {
                if isCurrent {
                    NowPlayingGlyph(playing: model.isPlaying).foregroundStyle(.tint)
                } else {
                    Text(number, format: .number).font(.body.monospacedDigit()).foregroundStyle(.secondary)
                }
            }
            .frame(minWidth: 24, alignment: .center)
        }
    }

    @ViewBuilder private func menuActions(for item: QueueItem) -> some View {
        Section {
            Button("Play Next", systemImage: SongSwipeAction.playNext.icon) { perform(.playNext) }
            Button("Play Last", systemImage: "text.line.last.and.arrowtriangle.forward") { model.queueSongLast(source) }
        }
        Section {
            Button(favoriteTitle(item), systemImage: model.isFavorite(item) ? "heart.slash" : "heart") { perform(.favorite) }
            Button("Add to Playlist…", systemImage: "text.badge.plus") { addingToPlaylist = true }
        }
        Section {
            if let albumID = model.albumID(item) {
                NavigationLink(value: MusicRoute.album(albumID)) { Label("Go to Album", systemImage: "square.stack") }
            }
            if let artistID = model.artistID(item) {
                NavigationLink(value: MusicRoute.artist(artistID)) { Label("Go to Artist", systemImage: "music.microphone") }
            }
            if let url = PlayerMenuItems.searchURL(title: model.display(item).title, artist: model.display(item).artist) {
                ShareLink("Share Song…", item: url)
            }
        }
    }

    @ViewBuilder private func swipeButton(_ action: SongSwipeAction, item: QueueItem) -> some View {
        if swipesEnabled, action != .none {
            Button(action == .favorite ? favoriteTitle(item) : action.title,
                   systemImage: action == .favorite && model.isFavorite(item) ? "heart.slash" : action.icon) { perform(action) }
                .tint(action.tint)
        }
    }

    private func favoriteTitle(_ item: QueueItem) -> String { model.isFavorite(item) ? "Remove from Favorites" : "Favorite" }

    private func perform(_ action: SongSwipeAction) {
        actionTick += 1
        switch action {
        case .favorite: model.toggleSongFavorite(source)
        case .playNext: model.queueSongNext(source)
        case .playNow: model.playSong(source, in: context)
        case .none: break
        }
    }
}

struct NowPlayingGlyph: View {
    let playing: Bool

    var body: some View {
        Image(systemName: "waveform")
            .font(.subheadline.weight(.semibold))
            .symbolEffect(.variableColor.iterative.dimInactiveLayers, options: .repeat(.continuous), isActive: playing)
            .accessibilityLabel(playing ? "Now playing" : "Paused")
    }
}

private struct SongPreview: View {
    let url: URL?
    let display: SongDisplay

    var body: some View {
        HStack(spacing: 12) {
            Artwork(url: url, radius: 8).frame(width: 64, height: 64)
            VStack(alignment: .leading, spacing: 2) {
                Text(display.title).font(.headline).lineLimit(2)
                Text(display.artist).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .frame(width: 300)
    }
}
