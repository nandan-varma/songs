import ModesCore
import SwiftUI

struct LyricsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var synced: SaavnAPI.SyncedLyrics?
    @State private var text: String?
    @State private var failed = false
    @State private var attempt = 0

    var body: some View {
        NavigationStack {
            Group {
                if let synced, !synced.lines.isEmpty {
                    SyncedLines(lines: synced.lines)
                } else if let plain = synced?.plain ?? text {
                    ScrollView { Text(plain).font(.title3.weight(.semibold)).padding(24).frame(maxWidth: .infinity, alignment: .leading) }
                } else if failed {
                    LoadFailedView { attempt += 1 }
                } else {
                    List { SkeletonRows(count: 6) }.musicListStyle()
                }
            }
            .navigationTitle("Lyrics").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.fontWeight(.semibold) } }
            .task(id: "\(model.current?.id ?? "")|\(attempt)") {
                guard let item = model.current else { return }
                failed = false; synced = nil; text = nil
                async let timed = model.syncedLyrics(for: item)
                async let plain = model.lyrics(for: item.id)
                let found = await timed
                let fallback = await plain
                synced = found
                text = found == nil ? fallback : nil
                failed = found == nil && fallback == nil
            }
        }
    }
}

private struct SyncedLines: View {
    @Environment(AppModel.self) private var model
    let lines: [SaavnAPI.SyncedLine]

    private var active: Int {
        let time = model.progress + 0.25
        return lines.lastIndex { $0.time <= time } ?? -1
    }

    var body: some View {
        let current = active
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 18) {
                    ForEach(Array(lines.enumerated()), id: \.offset) { index, line in
                        let distance = abs(index - current)
                        Button { model.seek(toSeconds: line.time) } label: {
                            Text(line.text.isEmpty ? "•••" : line.text)
                                .font(.title3.weight(.bold)).multilineTextAlignment(.leading)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .opacity(index == current ? 1 : (index < current ? 0.3 : 0.45))
                                .blur(radius: index == current ? 0 : min(CGFloat(distance), 3) * 0.7)
                                .scaleEffect(index == current ? 1 : 0.96, anchor: .leading)
                        }
                        .buttonStyle(.plain)
                        .id(index)
                        .accessibilityAddTraits(index == current ? .isSelected : [])
                    }
                }
                .padding(.horizontal, 24)
                .padding(.vertical, 40)
            }
            .scrollIndicators(.hidden)
            .onChange(of: current) { _, new in
                guard new >= 0 else { return }
                withAnimation(.easeInOut(duration: 0.55)) { proxy.scrollTo(new, anchor: UnitPoint(x: 0.5, y: 0.3)) }
            }
        }
        .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.06),
                                     .init(color: .black, location: 0.9), .init(color: .clear, location: 1)],
                             startPoint: .top, endPoint: .bottom))
    }
}
