import SwiftUI

extension View {
    func collectionTitle(_ title: String, visible: Binding<Bool>, after threshold: CGFloat = 300) -> some View {
        onScrollGeometryChange(for: Bool.self) { $0.contentOffset.y + $0.contentInsets.top > threshold } action: { _, past in
            withAnimation(.easeInOut(duration: 0.2)) { visible.wrappedValue = past }
        }
        .toolbar {
            ToolbarItem(placement: .principal) {
                Text(title).font(.headline).lineLimit(1).opacity(visible.wrappedValue ? 1 : 0)
            }
        }
        .navigationTitle(title)
        .toolbarTitleDisplayMode(.inline)
    }
}
