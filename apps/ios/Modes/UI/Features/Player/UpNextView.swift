import ModesCore
import SwiftUI

struct UpNextView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                let queue = model.upNext
                if queue.isEmpty {
                    ContentUnavailableView("Nothing Up Next", systemImage: "list.bullet",
                                           description: Text("Songs you queue and picks for you appear here."))
                } else {
                    let context = queue.map { SongReference.queued($0) }
                    List {
                        ForEach(queue) { item in
                            SongRow(source: .queued(item), context: context, detail: model.settings.showWhy ? item.why : nil)
                        }
                    }
                    .musicListStyle()
                }
            }
            .navigationTitle("Playing Next").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done", role: .confirm) { dismiss() } } }
            .musicRoutes()
        }
    }
}
