import Foundation
@testable import ModesCore

enum TestEncoder {
    static let directory = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().deletingLastPathComponent()
        .appendingPathComponent("Modes/Resources")

    static let item: ItemEncoder = {
        do {
            return try ItemEncoder(table: Data(contentsOf: directory.appendingPathComponent("table_fp16.bin")),
                                   vocabulary: Data(contentsOf: directory.appendingPathComponent("vocab.json")))
        } catch { fatalError("encoder resources missing: \(error)") }
    }()

    static let encoder = SongEncoder(item: item)
}
