import ModesCore
import SwiftUI

struct HomeView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        RootStack {
            List {
                let slate = model.homeSlate
                if slate.isEmpty {
                    if model.homeFailed {
                        LoadFailedView { Task { await model.refreshHome() } }.listRowBackground(Color.clear).listRowSeparator(.hidden)
                    } else if model.homeReady {
                        ContentUnavailableView("Nothing to Play Yet", systemImage: "music.note",
                                               description: Text("Songs picked for you will appear here."))
                            .listRowBackground(Color.clear).listRowSeparator(.hidden)
                    } else {
                        SkeletonRows(count: 12)
                    }
                } else {
                    let context = slate.map { SongReference.queued($0) }
                    ForEach(slate) { item in
                        SongRow(source: .queued(item), context: context)
                    }
                }
            }
            .musicListStyle()
            .navigationTitle("Listen Now")
            .navigationSubtitle(subtitle)
            .task(id: model.homeVersion) { await model.loadHomeSlate() }
            .refreshable { await model.refreshHome() }
        }
    }

    private var subtitle: String {
        let languages = model.settings.languages.map(\.capitalized)
        return (["For You"] + languages).joined(separator: " · ")
    }
}
