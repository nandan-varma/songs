import SwiftUI

struct CollectionHeader<Art: View>: View {
    let title: String
    var subtitle = ""
    var meta = ""
    var round = false
    var context: [SongReference] = []
    @ViewBuilder var artwork: Art

    var body: some View {
        VStack(spacing: 0) {
            artwork
                .clipShape(round ? AnyShape(.circle) : AnyShape(.rect(cornerRadius: 10, style: .continuous)))
                .frame(maxWidth: round ? 180 : 240)
                .shadow(color: .black.opacity(0.22), radius: 18, y: 10)
                .padding(.bottom, 16)
            Text(title).font(.title2.bold()).multilineTextAlignment(.center).lineLimit(3)
                .minimumScaleFactor(0.85)
            if !subtitle.isEmpty {
                Text(subtitle).font(.title3).foregroundStyle(.tint).multilineTextAlignment(.center).lineLimit(2)
                    .padding(.top, 2)
            }
            if !meta.isEmpty {
                Text(meta).font(.footnote.weight(.medium)).foregroundStyle(.secondary)
                    .multilineTextAlignment(.center).lineLimit(2).padding(.top, 4)
            }
            if !context.isEmpty { PlayShuffleButtons(context: context).padding(.top, 16) }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 4)
        .padding(.bottom, 16)
        .listRowInsets(EdgeInsets(top: 0, leading: MusicLayout.pageInset, bottom: 0, trailing: MusicLayout.pageInset))
        .listRowBackground(Color.clear)
        .listRowSeparator(.hidden)
    }
}

struct PlayShuffleButtons: View {
    @Environment(AppModel.self) private var model
    let context: [SongReference]

    var body: some View {
        HStack(spacing: 12) {
            Button {
                guard let first = context.first else { return }
                model.playSong(first, in: context)
            } label: { Label("Play", systemImage: "play.fill").frame(maxWidth: .infinity) }
            Button {
                let shuffled = context.shuffled()
                guard let first = shuffled.first else { return }
                model.playSong(first, in: shuffled)
            } label: { Label("Shuffle", systemImage: "shuffle").frame(maxWidth: .infinity) }
        }
        .font(.body.weight(.semibold))
        .foregroundStyle(.tint)
        .buttonStyle(.glass)
        .controlSize(.large)
        .disabled(context.isEmpty)
    }
}

struct CollectionFooter: View {
    let text: String

    var body: some View {
        Text(text).font(.footnote).foregroundStyle(.secondary)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, 12)
            .padding(.bottom, 20)
            .listRowInsets(EdgeInsets(top: 0, leading: MusicLayout.pageInset, bottom: 0, trailing: MusicLayout.pageInset))
            .listRowBackground(Color.clear)
            .listRowSeparator(.hidden)
    }

    static func songs(_ count: Int, seconds: Double = 0) -> String {
        let songs = count == 1 ? "1 song" : "\(count) songs"
        let minutes = Int((seconds / 60).rounded())
        guard minutes > 0 else { return songs }
        return songs + ", " + Duration.seconds(minutes * 60).formatted(.units(allowed: [.hours, .minutes], width: .wide))
    }
}

struct ArtworkBackdrop: View {
    let url: URL?
    @Environment(\.colorScheme) private var scheme
    @State private var tint: Color?

    var body: some View {
        LinearGradient(stops: [.init(color: (tint ?? .clear).opacity(scheme == .dark ? 0.7 : 0.35), location: 0),
                               .init(color: Color(.systemBackground), location: 0.6)],
                       startPoint: .top, endPoint: .bottom)
            .background(Color(.systemBackground))
            .ignoresSafeArea()
            .animation(.easeOut(duration: 0.5), value: tint)
            .task(id: url) {
                guard let url else { return }
                var image = ImagePipeline.shared.cached(url)
                if image == nil { image = await ImagePipeline.shared.image(for: url) }
                guard let colors = image?.gridColors(), !colors.isEmpty else { return }
                tint = UIImage.playerTint(from: colors[1])
            }
    }
}
