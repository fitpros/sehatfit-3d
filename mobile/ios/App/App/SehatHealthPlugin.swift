import Foundation
import Capacitor
import HealthKit

/// SehatFit's own read-only bridge to Apple Health.
/// Reads steps, walking/running distance, active energy and workouts for the last few days.
/// It asks only for READ access and never writes to Apple Health.
@objc(SehatHealthPlugin)
public class SehatHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SehatHealthPlugin"
    public let jsName = "SehatHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readDays", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openStore", returnType: CAPPluginReturnPromise)
    ]

    private let store = HKHealthStore()

    private var readTypes: Set<HKObjectType> {
        [
            HKQuantityType(.stepCount),
            HKQuantityType(.distanceWalkingRunning),
            HKQuantityType(.distanceCycling),
            HKQuantityType(.activeEnergyBurned),
            HKObjectType.workoutType()
        ]
    }

    private static let dayFormat: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone.current
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    private func dayKey(_ d: Date) -> String {
        SehatHealthPlugin.dayFormat.timeZone = TimeZone.current
        return SehatHealthPlugin.dayFormat.string(from: d)
    }

    @objc func status(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.resolve(["available": false, "reason": "unsupported", "granted": false])
            return
        }
        // Apple does not tell apps whether read access was allowed, only whether we have asked.
        store.getRequestStatusForAuthorization(toShare: [], read: readTypes) { status, _ in
            call.resolve(["available": true, "reason": "ok", "granted": status == .unnecessary])
        }
    }

    @objc func requestAccess(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.resolve(["granted": false])
            return
        }
        store.requestAuthorization(toShare: [], read: readTypes) { ok, _ in
            call.resolve(["granted": ok])
        }
    }

    @objc func openStore(_ call: CAPPluginCall) {
        call.resolve()
    }

    @objc func readDays(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("unavailable"); return }
        let days = max(1, min(30, call.getInt("days") ?? 14))
        let cal = Calendar.current
        let todayStart = cal.startOfDay(for: Date())
        guard let start = cal.date(byAdding: .day, value: -(days - 1), to: todayStart),
              let end = cal.date(byAdding: .day, value: 1, to: todayStart) else { call.reject("read_failed"); return }

        let group = DispatchGroup()
        let lock = NSLock()
        var steps: [String: Double] = [:]
        var meters: [String: Double] = [:]
        var kcal: [String: Double] = [:]
        var sessions: [[String: Any]] = []

        func daily(_ id: HKQuantityTypeIdentifier, _ unit: HKUnit, _ into: @escaping (String, Double) -> Void) {
            group.enter()
            let q = HKStatisticsCollectionQuery(
                quantityType: HKQuantityType(id),
                quantitySamplePredicate: HKQuery.predicateForSamples(withStart: start, end: end),
                options: .cumulativeSum,
                anchorDate: todayStart,
                intervalComponents: DateComponents(day: 1))
            q.initialResultsHandler = { _, results, _ in
                results?.enumerateStatistics(from: start, to: end) { s, _ in
                    let v = s.sumQuantity()?.doubleValue(for: unit) ?? 0
                    let k = self.dayKey(s.startDate)
                    lock.lock(); into(k, v); lock.unlock()
                }
                group.leave()
            }
            store.execute(q)
        }
        daily(.stepCount, .count()) { k, v in steps[k, default: 0] += v }
        daily(.distanceWalkingRunning, .meter()) { k, v in meters[k, default: 0] += v }
        daily(.distanceCycling, .meter()) { k, v in meters[k, default: 0] += v }
        daily(.activeEnergyBurned, .kilocalorie()) { k, v in kcal[k, default: 0] += v }

        group.enter()
        let wq = HKSampleQuery(
            sampleType: HKObjectType.workoutType(),
            predicate: HKQuery.predicateForSamples(withStart: start, end: end),
            limit: 200,
            sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, samples, _ in
            for case let w as HKWorkout in samples ?? [] {
                let min = Int(w.duration / 60)
                if min < 1 { continue }
                var dist = 0.0
                for id in [HKQuantityTypeIdentifier.distanceWalkingRunning, .distanceCycling] {
                    dist += w.statistics(for: HKQuantityType(id))?.sumQuantity()?.doubleValue(for: .meter()) ?? 0
                }
                let energy = w.statistics(for: HKQuantityType(.activeEnergyBurned))?.sumQuantity()?.doubleValue(for: .kilocalorie()) ?? 0
                let item: [String: Any] = [
                    "id": w.uuid.uuidString,
                    "d": self.dayKey(w.startDate),
                    "kind": self.kindOf(w.workoutActivityType),
                    "min": min,
                    "meters": dist,
                    "kcal": energy
                ]
                lock.lock(); sessions.append(item); lock.unlock()
            }
            group.leave()
        }
        store.execute(wq)

        group.notify(queue: .main) {
            var out: [[String: Any]] = []
            var d = start
            while d < end {
                let k = self.dayKey(d)
                out.append(["d": k, "steps": steps[k] ?? 0, "meters": meters[k] ?? 0, "kcal": kcal[k] ?? 0])
                guard let next = cal.date(byAdding: .day, value: 1, to: d) else { break }
                d = next
            }
            call.resolve(["days": out, "sessions": sessions])
        }
    }

    private func kindOf(_ t: HKWorkoutActivityType) -> String {
        switch t {
        case .walking, .hiking: return "walk"
        case .running: return "run"
        case .cycling, .handCycling: return "bike"
        case .elliptical: return "ell"
        default: return "gym"
        }
    }
}

/// Bridge view controller that registers SehatFit's own plugin.
class SehatBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SehatHealthPlugin())
    }
}
