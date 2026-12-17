import Foundation

public struct SparseLearner: Codable, Sendable {
    public static let dimension = FeatureHasher.dimension + ItemEncoder.dimension

    public private(set) var prior: Float
    public private(set) var precision: [Float]
    public private(set) var information: [Float]
    public private(set) var observations = 0

    public init(prior: Float = 1) {
        self.prior = prior
        precision = [Float](repeating: prior, count: Self.dimension)
        information = [Float](repeating: 0, count: Self.dimension)
    }

    private enum CodingKeys: String, CodingKey { case prior, precision, information, observations }

    public init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        prior = try container.decode(Float.self, forKey: .prior)
        precision = try container.decode([Float].self, forKey: .precision)
        information = try container.decode([Float].self, forKey: .information)
        observations = try container.decode(Int.self, forKey: .observations)
        guard precision.count == Self.dimension, information.count == Self.dimension else {
            throw DecodingError.dataCorruptedError(forKey: .precision, in: container,
                                                   debugDescription: "learner shape mismatch")
        }
    }

    public mutating func observe(_ features: SparseFeatures, target: Float, weight: Float) {
        guard weight > 0 else { return }
        for (index, value) in zip(features.indices, features.values) {
            let featureIndex = Int(index)
            precision[featureIndex] += weight * value * value
            information[featureIndex] += weight * target * value
        }
        observations += 1
    }

    public func mean(_ features: SparseFeatures) -> Float {
        var total: Float = 0
        for (index, value) in zip(features.indices, features.values) {
            let featureIndex = Int(index)
            total += information[featureIndex] / precision[featureIndex] * value
        }
        return total
    }

    public func weight(ofToken token: String) -> Float {
        let (index, sign) = FeatureHasher.bucket(token)
        return sign * information[Int(index)] / precision[Int(index)]
    }
}