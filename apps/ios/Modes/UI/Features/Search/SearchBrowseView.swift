import ModesCore
import SwiftUI

struct SearchBrowseView: View {
    @Environment(AppModel.self) private var model
    @State private var sections: [HotSection] = []
    @State private var charts: [SaavnAPI.Chart] = []
    @State private var loading = true
    @State private var failed = false
    @State private var retry = 0

    struct HotSection: Identifiable {
        let language: String
        let hits: [SaavnAPI.Hit]
        var id: String { language }
    }

    var body: some View {
        Group {
            if loading {
                List { SkeletonRows() }.musicListStyle()
            } else if failed {
                LoadFailedView { retry += 1 }
            } else if sections.isEmpty, charts.isEmpty {
                ContentUnavailableView("No Songs Yet", systemImage: "music.note")
            } else {
                List {
                    ForEach(sections) { section in
                        let context = section.hits.map { SongReference.hit($0) }
                        SectionHeading(title: section.language.capitalized).listRowSeparator(.hidden)
                        ForEach(section.hits) { SongRow(source: .hit($0), context: context) }
                    }
                    if !charts.isEmpty {
                        SectionHeading(title: "Charts").listRowSeparator(.hidden)
                        ForEach(charts) { chart in
                            CollectionRow(route: .chart(chart.id), imageURL: chart.image, title: chart.name,
                                          subtitle: chart.songCount.map { CollectionFooter.songs($0) } ?? "")
                        }
                    }
                }
                .musicListStyle()
            }
        }
        .task(id: LoadKey(languages: model.settings.languages, delivery: model.delivery, retry: retry)) {
            await load()
        }
        .task(id: "charts|\(model.delivery)") {
            charts = (try? await SaavnAPI.charts(delivery: model.delivery)) ?? []
            ImagePipeline.shared.prefetch(charts.compactMap(\.image))
        }
    }

    private func load() async {
        loading = true
        failed = false
        let languages = model.settings.languages
        guard !languages.isEmpty else {
            sections = []
            loading = false
            return
        }
        var loaded: [HotSection] = []
        for language in languages {
            do {
                let hits = try await SaavnAPI.trending(language: language, delivery: model.delivery)
                guard !Task.isCancelled else { return }
                if !hits.isEmpty { loaded.append(HotSection(language: language, hits: Array(hits.prefix(20)))) }
            } catch {
                guard !Task.isCancelled else { return }
            }
        }
        guard !Task.isCancelled else { return }
        sections = loaded
        failed = loaded.isEmpty
        loading = false
        ImagePipeline.shared.prefetch(loaded.flatMap { $0.hits.compactMap(\.song.image) })
    }

    private struct LoadKey: Equatable {
        let languages: [String]
        let delivery: Delivery
        let retry: Int
    }
}
