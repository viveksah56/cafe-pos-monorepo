# Flutter app file tree

```text
app/
├── android/
│   ├── app/
│   │   ├── src/
│   │   │   ├── debug/
│   │   │   │   └── AndroidManifest.xml
│   │   │   ├── main/
│   │   │   │   ├── java/
│   │   │   │   │   └── io/
│   │   │   │   │       └── flutter/
│   │   │   │   │           └── plugins/
│   │   │   │   ├── kotlin/
│   │   │   │   │   └── com/
│   │   │   │   │       └── cafepos/
│   │   │   │   │           └── cafepos_mobile/
│   │   │   │   │               └── MainActivity.kt
│   │   │   │   ├── res/
│   │   │   │   │   ├── drawable/
│   │   │   │   │   │   └── launch_background.xml
│   │   │   │   │   ├── drawable-v21/
│   │   │   │   │   │   └── launch_background.xml
│   │   │   │   │   ├── mipmap-hdpi/
│   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   ├── mipmap-mdpi/
│   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   ├── mipmap-xhdpi/
│   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   ├── mipmap-xxhdpi/
│   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   ├── mipmap-xxxhdpi/
│   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   ├── values/
│   │   │   │   │   │   └── styles.xml
│   │   │   │   │   └── values-night/
│   │   │   │   │       └── styles.xml
│   │   │   │   └── AndroidManifest.xml
│   │   │   └── profile/
│   │   │       └── AndroidManifest.xml
│   │   └── build.gradle.kts
│   ├── gradle/
│   │   └── wrapper/
│   │       ├── gradle-wrapper.jar
│   │       └── gradle-wrapper.properties
│   ├── .gitignore
│   ├── build.gradle.kts
│   ├── gradle.properties
│   ├── gradlew
│   ├── gradlew.bat
│   └── settings.gradle.kts
├── assets/
│   └── images/
│       └── cafe-login.jpg
├── ios/
│   ├── Flutter/
│   │   ├── AppFrameworkInfo.plist
│   │   ├── Debug.xcconfig
│   │   └── Release.xcconfig
│   ├── Runner/
│   │   ├── Assets.xcassets/
│   │   │   ├── AppIcon.appiconset/
│   │   │   │   ├── Contents.json
│   │   │   │   ├── Icon-App-1024x1024@1x.png
│   │   │   │   ├── Icon-App-20x20@1x.png
│   │   │   │   ├── Icon-App-20x20@2x.png
│   │   │   │   ├── Icon-App-20x20@3x.png
│   │   │   │   ├── Icon-App-29x29@1x.png
│   │   │   │   ├── Icon-App-29x29@2x.png
│   │   │   │   ├── Icon-App-29x29@3x.png
│   │   │   │   ├── Icon-App-40x40@1x.png
│   │   │   │   ├── Icon-App-40x40@2x.png
│   │   │   │   ├── Icon-App-40x40@3x.png
│   │   │   │   ├── Icon-App-60x60@2x.png
│   │   │   │   ├── Icon-App-60x60@3x.png
│   │   │   │   ├── Icon-App-76x76@1x.png
│   │   │   │   ├── Icon-App-76x76@2x.png
│   │   │   │   └── Icon-App-83.5x83.5@2x.png
│   │   │   └── LaunchImage.imageset/
│   │   │       ├── Contents.json
│   │   │       ├── LaunchImage.png
│   │   │       ├── LaunchImage@2x.png
│   │   │       ├── LaunchImage@3x.png
│   │   │       └── README.md
│   │   ├── Base.lproj/
│   │   │   ├── LaunchScreen.storyboard
│   │   │   └── Main.storyboard
│   │   ├── AppDelegate.swift
│   │   ├── Info.plist
│   │   ├── Runner-Bridging-Header.h
│   │   └── SceneDelegate.swift
│   ├── Runner.xcodeproj/
│   │   ├── project.xcworkspace/
│   │   │   ├── xcshareddata/
│   │   │   │   ├── IDEWorkspaceChecks.plist
│   │   │   │   └── WorkspaceSettings.xcsettings
│   │   │   └── contents.xcworkspacedata
│   │   ├── xcshareddata/
│   │   │   └── xcschemes/
│   │   │       └── Runner.xcscheme
│   │   └── project.pbxproj
│   ├── Runner.xcworkspace/
│   │   ├── xcshareddata/
│   │   │   ├── IDEWorkspaceChecks.plist
│   │   │   └── WorkspaceSettings.xcsettings
│   │   └── contents.xcworkspacedata
│   ├── RunnerTests/
│   │   └── RunnerTests.swift
│   └── .gitignore
├── lib/
│   ├── core/
│   │   ├── api/
│   │   │   ├── api_error.dart
│   │   │   ├── api_field_error.dart
│   │   │   ├── api_meta.dart
│   │   │   ├── api_response.dart
│   │   │   ├── api_status.dart
│   │   │   ├── cafe_api.dart
│   │   │   └── pagination_meta.dart
│   │   ├── config/
│   │   │   ├── api_origin.dart
│   │   │   └── app_constants.dart
│   │   ├── design/
│   │   │   ├── cafe_qr.dart
│   │   │   ├── cafe_theme.dart
│   │   │   └── cafe_widgets.dart
│   │   ├── errors/
│   │   │   ├── api_exception.dart
│   │   │   ├── error_mapper.dart
│   │   │   └── network_exception.dart
│   │   └── models/
│   │       └── operation_models.dart
│   ├── features/
│   │   ├── account/
│   │   │   └── presentation/
│   │   │       └── account_page.dart
│   │   ├── audit/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   └── audit_log.dart
│   │   │   │   └── audit_api.dart
│   │   │   └── presentation/
│   │   │       └── audit_page.dart
│   │   ├── auth/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   └── staff_session.dart
│   │   │   │   └── staff_session_api.dart
│   │   │   └── presentation/
│   │   │       ├── credential_page.dart
│   │   │       └── sign_in_page.dart
│   │   ├── billing/
│   │   │   ├── data/
│   │   │   │   └── fiscal_service.dart
│   │   │   └── presentation/
│   │   │       ├── widgets/
│   │   │       │   └── thermal_receipt.dart
│   │   │       ├── mobile_billing_page.dart
│   │   │       ├── mobile_fiscal_page.dart
│   │   │       ├── mobile_fiscal_preview.dart
│   │   │       └── mobile_receipt_page.dart
│   │   ├── cash_register/
│   │   │   └── presentation/
│   │   │       └── mobile_daybook_page.dart
│   │   ├── catalog/
│   │   │   └── presentation/
│   │   │       └── mobile_menu_page.dart
│   │   ├── connection/
│   │   │   └── presentation/
│   │   │       └── connection_page.dart
│   │   ├── equipment/
│   │   │   └── presentation/
│   │   │       └── mobile_equipment_page.dart
│   │   ├── inventory/
│   │   │   └── presentation/
│   │   │       ├── mobile_inventory_page.dart
│   │   │       └── mobile_transfers_page.dart
│   │   ├── kitchen/
│   │   │   └── presentation/
│   │   │       ├── mobile_handoff_page.dart
│   │   │       └── prep_page.dart
│   │   ├── orders/
│   │   │   └── presentation/
│   │   │       └── mobile_fulfillment_page.dart
│   │   ├── outlets/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   └── outlet.dart
│   │   │   │   └── outlets_api.dart
│   │   │   └── presentation/
│   │   │       ├── outlet_page.dart
│   │   │       └── outlets_page.dart
│   │   ├── payments/
│   │   │   ├── data/
│   │   │   │   └── payment_checkout_service.dart
│   │   │   └── presentation/
│   │   │       ├── widgets/
│   │   │       │   ├── mobile_khalti_checkout.dart
│   │   │       │   └── mobile_payment_qr.dart
│   │   │       ├── mobile_gateways_page.dart
│   │   │       └── mobile_settlements_page.dart
│   │   ├── platform/
│   │   │   └── presentation/
│   │   │       └── platform_page.dart
│   │   ├── pos/
│   │   │   ├── data/
│   │   │   │   └── models/
│   │   │   │       └── counter_models.dart
│   │   │   └── presentation/
│   │   │       ├── widgets/
│   │   │       │   └── counter_item_form.dart
│   │   │       └── counter_page.dart
│   │   ├── procurement/
│   │   │   └── presentation/
│   │   │       └── mobile_purchasing_page.dart
│   │   ├── reports/
│   │   │   ├── data/
│   │   │   │   └── reports_api.dart
│   │   │   └── presentation/
│   │   │       ├── mobile_sales_pages.dart
│   │   │       └── shift_summary.dart
│   │   ├── staff/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   ├── access_role.dart
│   │   │   │   │   └── staff_membership.dart
│   │   │   │   └── staff_access_api.dart
│   │   │   └── presentation/
│   │   │       ├── widgets/
│   │   │       │   └── role_editor.dart
│   │   │       └── staff_page.dart
│   │   ├── tables/
│   │   │   └── presentation/
│   │   │       └── mobile_floor_page.dart
│   │   └── workspace/
│   │       ├── navigation/
│   │       │   └── outlet_modules.dart
│   │       └── presentation/
│   │           ├── ops_screen.dart
│   │           └── workspace_page.dart
│   ├── app.dart
│   └── main.dart
├── test/
│   ├── api_fixture.dart
│   ├── api_response_test.dart
│   ├── mobile_sync_test.dart
│   ├── preparation_test.dart
│   ├── purchasing_test.dart
│   └── widget_test.dart
├── .gitignore
├── .metadata
├── analysis_options.yaml
├── pubspec.lock
├── pubspec.yaml
└── README.md
```
