import SwiftUI

struct SectionHeading<Destination: Hashable>: View {
    let title: String
    var destination: Destination?

    var body: some View {
        Group {
            if let destination {
                NavigationLink(value: destination) {
                    HStack(spacing: 4) {
                        Text(title)
                        Image(systemName: "chevron.forward").font(.subheadline.weight(.bold)).foregroundStyle(.secondary)
                    }
                }
                .buttonStyle(.plain)
            } else {
                Text(title)
            }
        }
        .font(.sectionTitle)
        .foregroundStyle(.primary)
        .textCase(nil)
        .accessibilityAddTraits(.isHeader)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, 14)
        .padding(.bottom, 2)
        .listRowInsets(EdgeInsets(top: 0, leading: MusicLayout.pageInset, bottom: 0, trailing: MusicLayout.pageInset))
    }
}

extension SectionHeading where Destination == Never {
    init(title: String) { self.title = title; destination = nil }
}
