import SwiftUI

struct SettingsToolbar: ToolbarContent {
    @Binding var presented: Bool
    let namespace: Namespace.ID

    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            Button("Settings", systemImage: "gearshape") { presented = true }
        }
        .matchedTransitionSource(id: SettingsZoom.id, in: namespace)
    }
}

enum SettingsZoom { static let id = "settings" }

extension View {
    func settingsSheet(_ presented: Binding<Bool>, namespace: Namespace.ID) -> some View {
        sheet(isPresented: presented) {
            SettingsView().navigationTransition(.zoom(sourceID: SettingsZoom.id, in: namespace))
        }
    }
}
