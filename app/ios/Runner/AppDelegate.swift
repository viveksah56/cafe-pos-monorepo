import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  private var paymentLinks: FlutterMethodChannel?
  private var pendingReturn: String?
  private var dartListening = false

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    dartListening = false
    let channel = FlutterMethodChannel(
      name: "com.cafepos.cafepos_mobile/deep_links",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { [weak self] call, result in
      guard call.method == "getInitialLink" else {
        result(FlutterMethodNotImplemented)
        return
      }
      let initial = self?.pendingReturn
      self?.pendingReturn = nil
      self?.dartListening = true
      result(initial)
    }
    paymentLinks = channel
  }

  func receivePaymentReturn(_ url: URL) {
    guard url.scheme == "cafepos", url.host == "payment-return",
          url.absoluteString.utf8.count <= 2048 else { return }
    if dartListening {
      paymentLinks?.invokeMethod("onLink", arguments: url.absoluteString)
    } else {
      pendingReturn = url.absoluteString
    }
  }
}
