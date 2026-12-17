import Foundation

public struct SparseFeatures: Equatable, Sendable {
    public let indices: [Int32]
    public let values: [Float]

    public init(indices: [Int32], values: [Float]) {
        self.indices = indices
        self.values = values
    }

    public var isEmpty: Bool { indices.isEmpty }
}

public enum FeatureHasher {
    public static let dimension = 1 << 15

    public static func bucket(_ token: String) -> (index: Int32, sign: Float) {
        var hash: UInt64 = 0xcbf2_9ce4_8422_2325
        for byte in token.utf8 {
            hash ^= UInt64(byte)
            hash = hash &* 0x0000_0100_0000_01b3
        }
        return (Int32(hash & 0x7fff), (hash >> 32) & 1 == 0 ? 1 : -1)
    }

    public static func vector(for song: SongFeatures) -> SparseFeatures {
        var values: [Int32: Float] = [:]
        for (token, weight) in song.tokens {
            let (index, sign) = bucket(token)
            values[index, default: 0] += weight * sign
        }
        let total = values.values.reduce(Float(0)) { $0 + $1 * $1 }
        let scale = total > 0 ? 1 / total.squareRoot() : 1
        let sorted = values.keys.sorted()
        return SparseFeatures(indices: sorted, values: sorted.map { values[$0, default: 0] * scale })
    }
}