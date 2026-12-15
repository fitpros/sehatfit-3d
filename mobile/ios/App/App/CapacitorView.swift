import SwiftUI
import Capacitor

struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> SehatBridgeViewController {
        SehatBridgeViewController()
    }

    func updateUIViewController(_ vc: SehatBridgeViewController, context: Context) {}
}
