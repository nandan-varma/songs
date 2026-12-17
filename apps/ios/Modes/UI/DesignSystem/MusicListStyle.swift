import SwiftUI

enum MusicLayout {
    static let rowArtwork: CGFloat = 48
    static let artworkRadius: CGFloat = 6
    static let rowSpacing: CGFloat = 12
    static let rowPadding: CGFloat = 4
    static let pageInset: CGFloat = 20
    static let trailingInset: CGFloat = 8
    static let rowInsets = EdgeInsets(top: 0, leading: pageInset, bottom: 0, trailing: trailingInset)
}

extension View {
    func musicListStyle() -> some View {
        listStyle(.plain)
            .scrollContentBackground(.hidden)
            .environment(\.defaultMinListRowHeight, MusicLayout.rowArtwork + 2 * MusicLayout.rowPadding)
    }

    func musicRow() -> some View {
        listRowInsets(MusicLayout.rowInsets)
            .listRowBackground(Color.clear)
            .listSectionSeparator(.hidden, edges: .top)
            .alignmentGuide(.listRowSeparatorTrailing) { $0[.trailing] }
    }
}
