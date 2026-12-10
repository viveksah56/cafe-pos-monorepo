package com.cafepos.cafepos_mobile

import android.content.Intent
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var paymentLinks: MethodChannel? = null
    private var pendingReturn: String? = null
    private var dartListening = false

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        receivePaymentReturn(intent)
        paymentLinks = MethodChannel(flutterEngine.dartExecutor.binaryMessenger,
            "com.cafepos.cafepos_mobile/deep_links").apply {
            setMethodCallHandler { call, result ->
                if (call.method == "getInitialLink") {
                    dartListening = true
                    val initial = pendingReturn
                    pendingReturn = null
                    result.success(initial)
                } else {
                    result.notImplemented()
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        receivePaymentReturn(intent)
    }

    override fun cleanUpFlutterEngine(flutterEngine: FlutterEngine) {
        paymentLinks?.setMethodCallHandler(null)
        paymentLinks = null
        dartListening = false
        super.cleanUpFlutterEngine(flutterEngine)
    }

    private fun receivePaymentReturn(intent: Intent?) {
        if (intent?.action != Intent.ACTION_VIEW) return
        val uri = intent.data ?: return
        if (uri.scheme != "cafepos" || uri.host != "payment-return") return
        if (uri.toString().length > 2048) return
        if (dartListening) {
            paymentLinks?.invokeMethod("onLink", uri.toString())
        } else {
            pendingReturn = uri.toString()
        }
    }
}
