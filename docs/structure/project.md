# Project file tree

```text
Cafe Pos/
├── .github/
│   └── workflows/
│       └── checks.yml
├── app/
│   ├── android/
│   │   ├── app/
│   │   │   ├── src/
│   │   │   │   ├── debug/
│   │   │   │   │   └── AndroidManifest.xml
│   │   │   │   ├── main/
│   │   │   │   │   ├── java/
│   │   │   │   │   │   └── io/
│   │   │   │   │   │       └── flutter/
│   │   │   │   │   │           └── plugins/
│   │   │   │   │   ├── kotlin/
│   │   │   │   │   │   └── com/
│   │   │   │   │   │       └── cafepos/
│   │   │   │   │   │           └── cafepos_mobile/
│   │   │   │   │   │               └── MainActivity.kt
│   │   │   │   │   ├── res/
│   │   │   │   │   │   ├── drawable/
│   │   │   │   │   │   │   └── launch_background.xml
│   │   │   │   │   │   ├── drawable-v21/
│   │   │   │   │   │   │   └── launch_background.xml
│   │   │   │   │   │   ├── mipmap-hdpi/
│   │   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   │   ├── mipmap-mdpi/
│   │   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   │   ├── mipmap-xhdpi/
│   │   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   │   ├── mipmap-xxhdpi/
│   │   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   │   ├── mipmap-xxxhdpi/
│   │   │   │   │   │   │   └── ic_launcher.png
│   │   │   │   │   │   ├── values/
│   │   │   │   │   │   │   └── styles.xml
│   │   │   │   │   │   └── values-night/
│   │   │   │   │   │       └── styles.xml
│   │   │   │   │   └── AndroidManifest.xml
│   │   │   │   └── profile/
│   │   │   │       └── AndroidManifest.xml
│   │   │   └── build.gradle.kts
│   │   ├── gradle/
│   │   │   └── wrapper/
│   │   │       ├── gradle-wrapper.jar
│   │   │       └── gradle-wrapper.properties
│   │   ├── .gitignore
│   │   ├── build.gradle.kts
│   │   ├── gradle.properties
│   │   ├── gradlew
│   │   ├── gradlew.bat
│   │   └── settings.gradle.kts
│   ├── assets/
│   │   └── images/
│   │       └── cafe-login.jpg
│   ├── ios/
│   │   ├── Flutter/
│   │   │   ├── AppFrameworkInfo.plist
│   │   │   ├── Debug.xcconfig
│   │   │   └── Release.xcconfig
│   │   ├── Runner/
│   │   │   ├── Assets.xcassets/
│   │   │   │   ├── AppIcon.appiconset/
│   │   │   │   │   ├── Contents.json
│   │   │   │   │   ├── Icon-App-1024x1024@1x.png
│   │   │   │   │   ├── Icon-App-20x20@1x.png
│   │   │   │   │   ├── Icon-App-20x20@2x.png
│   │   │   │   │   ├── Icon-App-20x20@3x.png
│   │   │   │   │   ├── Icon-App-29x29@1x.png
│   │   │   │   │   ├── Icon-App-29x29@2x.png
│   │   │   │   │   ├── Icon-App-29x29@3x.png
│   │   │   │   │   ├── Icon-App-40x40@1x.png
│   │   │   │   │   ├── Icon-App-40x40@2x.png
│   │   │   │   │   ├── Icon-App-40x40@3x.png
│   │   │   │   │   ├── Icon-App-60x60@2x.png
│   │   │   │   │   ├── Icon-App-60x60@3x.png
│   │   │   │   │   ├── Icon-App-76x76@1x.png
│   │   │   │   │   ├── Icon-App-76x76@2x.png
│   │   │   │   │   └── Icon-App-83.5x83.5@2x.png
│   │   │   │   └── LaunchImage.imageset/
│   │   │   │       ├── Contents.json
│   │   │   │       ├── LaunchImage.png
│   │   │   │       ├── LaunchImage@2x.png
│   │   │   │       ├── LaunchImage@3x.png
│   │   │   │       └── README.md
│   │   │   ├── Base.lproj/
│   │   │   │   ├── LaunchScreen.storyboard
│   │   │   │   └── Main.storyboard
│   │   │   ├── AppDelegate.swift
│   │   │   ├── Info.plist
│   │   │   ├── Runner-Bridging-Header.h
│   │   │   └── SceneDelegate.swift
│   │   ├── Runner.xcodeproj/
│   │   │   ├── project.xcworkspace/
│   │   │   │   ├── xcshareddata/
│   │   │   │   │   ├── IDEWorkspaceChecks.plist
│   │   │   │   │   └── WorkspaceSettings.xcsettings
│   │   │   │   └── contents.xcworkspacedata
│   │   │   ├── xcshareddata/
│   │   │   │   └── xcschemes/
│   │   │   │       └── Runner.xcscheme
│   │   │   └── project.pbxproj
│   │   ├── Runner.xcworkspace/
│   │   │   ├── xcshareddata/
│   │   │   │   ├── IDEWorkspaceChecks.plist
│   │   │   │   └── WorkspaceSettings.xcsettings
│   │   │   └── contents.xcworkspacedata
│   │   ├── RunnerTests/
│   │   │   └── RunnerTests.swift
│   │   └── .gitignore
│   ├── lib/
│   │   ├── core/
│   │   │   ├── api/
│   │   │   │   ├── api_error.dart
│   │   │   │   ├── api_field_error.dart
│   │   │   │   ├── api_meta.dart
│   │   │   │   ├── api_response.dart
│   │   │   │   ├── api_status.dart
│   │   │   │   ├── cafe_api.dart
│   │   │   │   └── pagination_meta.dart
│   │   │   ├── config/
│   │   │   │   ├── api_origin.dart
│   │   │   │   └── app_constants.dart
│   │   │   ├── design/
│   │   │   │   ├── cafe_qr.dart
│   │   │   │   ├── cafe_theme.dart
│   │   │   │   └── cafe_widgets.dart
│   │   │   ├── errors/
│   │   │   │   ├── api_exception.dart
│   │   │   │   ├── error_mapper.dart
│   │   │   │   └── network_exception.dart
│   │   │   └── models/
│   │   │       └── operation_models.dart
│   │   ├── features/
│   │   │   ├── account/
│   │   │   │   └── presentation/
│   │   │   │       └── account_page.dart
│   │   │   ├── audit/
│   │   │   │   ├── data/
│   │   │   │   │   ├── models/
│   │   │   │   │   │   └── audit_log.dart
│   │   │   │   │   └── audit_api.dart
│   │   │   │   └── presentation/
│   │   │   │       └── audit_page.dart
│   │   │   ├── auth/
│   │   │   │   ├── data/
│   │   │   │   │   ├── models/
│   │   │   │   │   │   └── staff_session.dart
│   │   │   │   │   └── staff_session_api.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── credential_page.dart
│   │   │   │       └── sign_in_page.dart
│   │   │   ├── billing/
│   │   │   │   ├── data/
│   │   │   │   │   └── fiscal_service.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── widgets/
│   │   │   │       │   └── thermal_receipt.dart
│   │   │   │       ├── mobile_billing_page.dart
│   │   │   │       ├── mobile_fiscal_page.dart
│   │   │   │       ├── mobile_fiscal_preview.dart
│   │   │   │       └── mobile_receipt_page.dart
│   │   │   ├── cash_register/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_daybook_page.dart
│   │   │   ├── catalog/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_menu_page.dart
│   │   │   ├── connection/
│   │   │   │   └── presentation/
│   │   │   │       └── connection_page.dart
│   │   │   ├── equipment/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_equipment_page.dart
│   │   │   ├── inventory/
│   │   │   │   └── presentation/
│   │   │   │       ├── mobile_inventory_page.dart
│   │   │   │       └── mobile_transfers_page.dart
│   │   │   ├── kitchen/
│   │   │   │   └── presentation/
│   │   │   │       ├── mobile_handoff_page.dart
│   │   │   │       └── prep_page.dart
│   │   │   ├── orders/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_fulfillment_page.dart
│   │   │   ├── outlets/
│   │   │   │   ├── data/
│   │   │   │   │   ├── models/
│   │   │   │   │   │   └── outlet.dart
│   │   │   │   │   └── outlets_api.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── outlet_page.dart
│   │   │   │       └── outlets_page.dart
│   │   │   ├── payments/
│   │   │   │   ├── data/
│   │   │   │   │   └── payment_checkout_service.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── widgets/
│   │   │   │       │   ├── mobile_khalti_checkout.dart
│   │   │   │       │   └── mobile_payment_qr.dart
│   │   │   │       ├── mobile_gateways_page.dart
│   │   │   │       └── mobile_settlements_page.dart
│   │   │   ├── platform/
│   │   │   │   └── presentation/
│   │   │   │       └── platform_page.dart
│   │   │   ├── pos/
│   │   │   │   ├── data/
│   │   │   │   │   └── models/
│   │   │   │   │       └── counter_models.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── widgets/
│   │   │   │       │   └── counter_item_form.dart
│   │   │   │       └── counter_page.dart
│   │   │   ├── procurement/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_purchasing_page.dart
│   │   │   ├── reports/
│   │   │   │   ├── data/
│   │   │   │   │   └── reports_api.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── mobile_sales_pages.dart
│   │   │   │       └── shift_summary.dart
│   │   │   ├── staff/
│   │   │   │   ├── data/
│   │   │   │   │   ├── models/
│   │   │   │   │   │   ├── access_role.dart
│   │   │   │   │   │   └── staff_membership.dart
│   │   │   │   │   └── staff_access_api.dart
│   │   │   │   └── presentation/
│   │   │   │       ├── widgets/
│   │   │   │       │   └── role_editor.dart
│   │   │   │       └── staff_page.dart
│   │   │   ├── tables/
│   │   │   │   └── presentation/
│   │   │   │       └── mobile_floor_page.dart
│   │   │   └── workspace/
│   │   │       ├── navigation/
│   │   │       │   └── outlet_modules.dart
│   │   │       └── presentation/
│   │   │           ├── ops_screen.dart
│   │   │           └── workspace_page.dart
│   │   ├── app.dart
│   │   └── main.dart
│   ├── test/
│   │   ├── api_fixture.dart
│   │   ├── api_response_test.dart
│   │   ├── mobile_sync_test.dart
│   │   ├── preparation_test.dart
│   │   ├── purchasing_test.dart
│   │   └── widget_test.dart
│   ├── .gitignore
│   ├── .metadata
│   ├── analysis_options.yaml
│   ├── pubspec.lock
│   ├── pubspec.yaml
│   └── README.md
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261123000100_foundation/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000100_auth/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000200_counter_versions/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000300_local_operations/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000400_guest_ordering/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000500_procurement/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000600_billing/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261124000700_fiscal/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261126000100_settlements/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261126000200_partial_receiving/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261126000300_scheduled_orders/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261127000100_tenant_onboarding_and_settings/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261127000200_audit_logs/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261127000300_payment_gateways/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261128000100_gateway_checkout_state/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261129000100_payment_checkout_expiry/
│   │   │   │   └── migration.sql
│   │   │   └── migration_lock.toml
│   │   ├── models/
│   │   │   ├── audit/
│   │   │   │   └── audit_logs.prisma
│   │   │   ├── billing/
│   │   │   │   ├── bill_items.prisma
│   │   │   │   ├── bills.prisma
│   │   │   │   ├── fiscal_documents.prisma
│   │   │   │   └── invoices.prisma
│   │   │   ├── cash-register/
│   │   │   │   ├── drawer_movements.prisma
│   │   │   │   ├── drawers.prisma
│   │   │   │   └── registers.prisma
│   │   │   ├── catalog/
│   │   │   │   ├── modifiers.prisma
│   │   │   │   ├── products.prisma
│   │   │   │   └── variants.prisma
│   │   │   ├── devices/
│   │   │   │   └── devices.prisma
│   │   │   ├── guest-ordering/
│   │   │   │   └── guest_orders.prisma
│   │   │   ├── identity/
│   │   │   │   ├── roles.prisma
│   │   │   │   ├── staff_invitations.prisma
│   │   │   │   ├── staff_password_resets.prisma
│   │   │   │   ├── staff_sessions.prisma
│   │   │   │   └── users.prisma
│   │   │   ├── inventory/
│   │   │   │   ├── recipes.prisma
│   │   │   │   ├── stock_items.prisma
│   │   │   │   ├── stock_movements.prisma
│   │   │   │   └── stock_transfers.prisma
│   │   │   ├── kitchen/
│   │   │   │   ├── station_memberships.prisma
│   │   │   │   ├── stations.prisma
│   │   │   │   └── tickets.prisma
│   │   │   ├── orders/
│   │   │   │   ├── held_orders.prisma
│   │   │   │   ├── order_lines.prisma
│   │   │   │   ├── orders.prisma
│   │   │   │   └── scheduled_orders.prisma
│   │   │   ├── payments/
│   │   │   │   ├── billing_refunds.prisma
│   │   │   │   ├── billing_settlements.prisma
│   │   │   │   ├── billing_tenders.prisma
│   │   │   │   └── outlet_payment_gateways.prisma
│   │   │   ├── procurement/
│   │   │   │   ├── purchase_lines.prisma
│   │   │   │   ├── purchase_orders.prisma
│   │   │   │   └── suppliers.prisma
│   │   │   ├── shared/
│   │   │   │   ├── command_results.prisma
│   │   │   │   └── resource_slugs.prisma
│   │   │   ├── tables/
│   │   │   │   ├── dining_tables.prisma
│   │   │   │   └── reservations.prisma
│   │   │   └── tenancy/
│   │   │       ├── businesses.prisma
│   │   │       ├── outlet_memberships.prisma
│   │   │       ├── outlet_sequences.prisma
│   │   │       └── outlets.prisma
│   │   ├── seeds/
│   │   │   ├── counter-fixtures.ts
│   │   │   └── seed.ts
│   │   └── schema.prisma
│   ├── scripts/
│   │   ├── compose-database.mjs
│   │   └── test-postgres.mjs
│   ├── src/
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── error/
│   │   │   ├── app.error.ts
│   │   │   ├── error-handler.ts
│   │   │   ├── error-normalizer.ts
│   │   │   ├── error.codes.ts
│   │   │   ├── error.types.ts
│   │   │   ├── index.ts
│   │   │   ├── not-found.ts
│   │   │   ├── prisma.error.ts
│   │   │   └── validation.error.ts
│   │   ├── infrastructure/
│   │   │   ├── database/
│   │   │   │   ├── client.ts
│   │   │   │   ├── idempotent-command.ts
│   │   │   │   └── transactions.ts
│   │   │   └── logger/
│   │   │       └── logger.ts
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts
│   │   │   ├── rate-limit.middleware.ts
│   │   │   ├── request-context.middleware.ts
│   │   │   └── validation.middleware.ts
│   │   ├── modules/
│   │   │   ├── access-control/
│   │   │   │   ├── auth-policy.ts
│   │   │   │   ├── role-presets.service.ts
│   │   │   │   ├── roles.controller.ts
│   │   │   │   ├── roles.repository.ts
│   │   │   │   ├── roles.routes.ts
│   │   │   │   ├── roles.schemas.ts
│   │   │   │   ├── roles.service.ts
│   │   │   │   └── roles.ts
│   │   │   ├── audit/
│   │   │   │   ├── audit.constants.ts
│   │   │   │   ├── audit.controller.ts
│   │   │   │   ├── audit.routes.ts
│   │   │   │   ├── audit.schema.ts
│   │   │   │   └── audit.service.ts
│   │   │   ├── auth/
│   │   │   │   ├── auth-input.ts
│   │   │   │   ├── auth.constants.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── auth.schema.ts
│   │   │   │   ├── password.ts
│   │   │   │   └── session.service.ts
│   │   │   ├── billing/
│   │   │   │   ├── bills/
│   │   │   │   │   ├── billing.controller.ts
│   │   │   │   │   ├── billing.repository.ts
│   │   │   │   │   ├── billing.routes.ts
│   │   │   │   │   ├── billing.schemas.ts
│   │   │   │   │   ├── bills.service.ts
│   │   │   │   │   └── counter-billing.service.ts
│   │   │   │   ├── fiscal/
│   │   │   │   │   ├── fiscal-pdf.service.ts
│   │   │   │   │   ├── fiscal-preview.service.ts
│   │   │   │   │   ├── fiscal-submission.service.ts
│   │   │   │   │   ├── fiscal.controller.ts
│   │   │   │   │   ├── fiscal.repository.ts
│   │   │   │   │   ├── fiscal.routes.ts
│   │   │   │   │   └── fiscal.service.ts
│   │   │   │   ├── receipts/
│   │   │   │   │   ├── cash-refunds.service.ts
│   │   │   │   │   ├── receipts.controller.ts
│   │   │   │   │   ├── receipts.repository.ts
│   │   │   │   │   ├── receipts.routes.ts
│   │   │   │   │   └── receipts.service.ts
│   │   │   │   └── taxes/
│   │   │   │       ├── tax-calculator.ts
│   │   │   │       └── tax-policy.ts
│   │   │   ├── cash-register/
│   │   │   │   ├── cash.controller.ts
│   │   │   │   ├── cash.repository.ts
│   │   │   │   ├── cash.routes.ts
│   │   │   │   ├── cash.schema.ts
│   │   │   │   ├── drawer-movements.service.ts
│   │   │   │   ├── drawer.service.ts
│   │   │   │   ├── register.controller.ts
│   │   │   │   ├── register.routes.ts
│   │   │   │   └── register.schemas.ts
│   │   │   ├── catalog/
│   │   │   │   ├── catalog.constants.ts
│   │   │   │   ├── catalog.controller.ts
│   │   │   │   ├── catalog.repository.ts
│   │   │   │   ├── catalog.routes.ts
│   │   │   │   ├── catalog.schemas.ts
│   │   │   │   └── catalog.service.ts
│   │   │   ├── devices/
│   │   │   │   ├── device-info.ts
│   │   │   │   ├── device.controller.ts
│   │   │   │   ├── device.routes.ts
│   │   │   │   ├── device.schema.ts
│   │   │   │   └── device.service.ts
│   │   │   ├── equipment/
│   │   │   │   ├── equipment.controller.ts
│   │   │   │   ├── equipment.routes.ts
│   │   │   │   ├── equipment.schema.ts
│   │   │   │   └── equipment.service.ts
│   │   │   ├── guest-ordering/
│   │   │   │   ├── guest-public.service.ts
│   │   │   │   ├── guest.controller.ts
│   │   │   │   ├── guest.repository.ts
│   │   │   │   ├── guest.routes.ts
│   │   │   │   ├── guest.schema.ts
│   │   │   │   └── guest.service.ts
│   │   │   ├── health/
│   │   │   │   ├── health.controller.ts
│   │   │   │   └── health.routes.ts
│   │   │   ├── inventory/
│   │   │   │   ├── transfers/
│   │   │   │   │   ├── transfers.controller.ts
│   │   │   │   │   ├── transfers.repository.ts
│   │   │   │   │   ├── transfers.routes.ts
│   │   │   │   │   ├── transfers.schemas.ts
│   │   │   │   │   └── transfers.service.ts
│   │   │   │   ├── stock-commands.service.ts
│   │   │   │   ├── stock.controller.ts
│   │   │   │   ├── stock.repository.ts
│   │   │   │   ├── stock.routes.ts
│   │   │   │   ├── stock.schema.ts
│   │   │   │   └── stock.service.ts
│   │   │   ├── kitchen/
│   │   │   │   ├── expo/
│   │   │   │   │   ├── expo.controller.ts
│   │   │   │   │   ├── expo.routes.ts
│   │   │   │   │   ├── expo.schema.ts
│   │   │   │   │   └── expo.service.ts
│   │   │   │   ├── prep.controller.ts
│   │   │   │   ├── prep.routes.ts
│   │   │   │   ├── prep.schemas.ts
│   │   │   │   └── prep.service.ts
│   │   │   ├── orders/
│   │   │   │   ├── holds/
│   │   │   │   │   ├── holds.controller.ts
│   │   │   │   │   ├── holds.routes.ts
│   │   │   │   │   ├── holds.schema.ts
│   │   │   │   │   └── holds.service.ts
│   │   │   │   ├── scheduled/
│   │   │   │   │   ├── scheduled.controller.ts
│   │   │   │   │   ├── scheduled.repository.ts
│   │   │   │   │   ├── scheduled.routes.ts
│   │   │   │   │   ├── scheduled.schema.ts
│   │   │   │   │   └── scheduled.service.ts
│   │   │   │   ├── counter-sales.controller.ts
│   │   │   │   ├── counter-sales.routes.ts
│   │   │   │   ├── orders.constants.ts
│   │   │   │   ├── sales.schemas.ts
│   │   │   │   └── sales.service.ts
│   │   │   ├── outlets/
│   │   │   │   ├── outlet-context.repository.ts
│   │   │   │   ├── outlet-policy.ts
│   │   │   │   ├── outlet-provisioning.service.ts
│   │   │   │   ├── outlets.controller.ts
│   │   │   │   ├── outlets.repository.ts
│   │   │   │   ├── outlets.routes.ts
│   │   │   │   ├── outlets.schema.ts
│   │   │   │   └── outlets.service.ts
│   │   │   ├── payments/
│   │   │   │   ├── checkout/
│   │   │   │   │   ├── checkout-link.ts
│   │   │   │   │   ├── checkout.controller.ts
│   │   │   │   │   ├── checkout.routes.ts
│   │   │   │   │   └── checkout.service.ts
│   │   │   │   ├── credentials/
│   │   │   │   │   ├── credential.crypto.ts
│   │   │   │   │   └── migrate-legacy.ts
│   │   │   │   ├── gateways/
│   │   │   │   │   ├── esewa/
│   │   │   │   │   │   └── esewa.adapter.ts
│   │   │   │   │   ├── khalti/
│   │   │   │   │   │   └── khalti.adapter.ts
│   │   │   │   │   ├── gateway.registry.ts
│   │   │   │   │   └── gateway.types.ts
│   │   │   │   ├── merchant-config/
│   │   │   │   │   ├── merchant-config.controller.ts
│   │   │   │   │   ├── merchant-config.routes.ts
│   │   │   │   │   ├── merchant-config.schemas.ts
│   │   │   │   │   └── merchant-config.service.ts
│   │   │   │   ├── settlements/
│   │   │   │   │   ├── settlement-scope.ts
│   │   │   │   │   ├── settlements.controller.ts
│   │   │   │   │   ├── settlements.repository.ts
│   │   │   │   │   ├── settlements.routes.ts
│   │   │   │   │   ├── settlements.schema.ts
│   │   │   │   │   └── settlements.service.ts
│   │   │   │   ├── tenders/
│   │   │   │   │   ├── floor-cash.controller.ts
│   │   │   │   │   ├── floor-cash.service.ts
│   │   │   │   │   ├── tenders.controller.ts
│   │   │   │   │   ├── tenders.repository.ts
│   │   │   │   │   ├── tenders.routes.ts
│   │   │   │   │   ├── tenders.schemas.ts
│   │   │   │   │   ├── tenders.service.ts
│   │   │   │   │   └── verification.service.ts
│   │   │   │   ├── payment.errors.ts
│   │   │   │   ├── payments.constants.ts
│   │   │   │   └── payments.routes.ts
│   │   │   ├── platform/
│   │   │   │   ├── platform.controller.ts
│   │   │   │   ├── platform.repository.ts
│   │   │   │   ├── platform.routes.ts
│   │   │   │   └── platform.service.ts
│   │   │   ├── procurement/
│   │   │   │   ├── procurement.controller.ts
│   │   │   │   ├── procurement.repository.ts
│   │   │   │   ├── procurement.routes.ts
│   │   │   │   ├── procurement.schema.ts
│   │   │   │   └── procurement.service.ts
│   │   │   ├── reports/
│   │   │   │   ├── dashboards/
│   │   │   │   │   ├── dashboard.controller.ts
│   │   │   │   │   ├── dashboard.repository.ts
│   │   │   │   │   ├── dashboard.routes.ts
│   │   │   │   │   └── dashboard.service.ts
│   │   │   │   ├── outlet-summary/
│   │   │   │   │   ├── outlet-summary.controller.ts
│   │   │   │   │   ├── outlet-summary.routes.ts
│   │   │   │   │   ├── outlet-summary.schema.ts
│   │   │   │   │   └── outlet-summary.service.ts
│   │   │   │   └── sales/
│   │   │   │       ├── sales-report.controller.ts
│   │   │   │       ├── sales-report.repository.ts
│   │   │   │       ├── sales-report.routes.ts
│   │   │   │       └── sales-report.schemas.ts
│   │   │   ├── staff/
│   │   │   │   ├── staff.controller.ts
│   │   │   │   ├── staff.routes.ts
│   │   │   │   ├── staff.schema.ts
│   │   │   │   └── staff.service.ts
│   │   │   ├── suppliers/
│   │   │   │   ├── suppliers.controller.ts
│   │   │   │   ├── suppliers.repository.ts
│   │   │   │   ├── suppliers.routes.ts
│   │   │   │   ├── suppliers.schemas.ts
│   │   │   │   └── suppliers.service.ts
│   │   │   ├── tables/
│   │   │   │   ├── floor.controller.ts
│   │   │   │   ├── floor.repository.ts
│   │   │   │   ├── floor.routes.ts
│   │   │   │   ├── floor.schema.ts
│   │   │   │   ├── floor.service.ts
│   │   │   │   └── reservations.service.ts
│   │   │   └── tenants/
│   │   │       ├── business.controller.ts
│   │   │       ├── business.repository.ts
│   │   │       ├── business.routes.ts
│   │   │       ├── business.schemas.ts
│   │   │       ├── business.service.ts
│   │   │       └── tenant.service.ts
│   │   ├── routes/
│   │   │   └── v1.routes.ts
│   │   ├── shared/
│   │   │   ├── date/
│   │   │   │   └── business-date.ts
│   │   │   ├── http/
│   │   │   │   ├── api-response.ts
│   │   │   │   ├── api-response.types.ts
│   │   │   │   ├── index.ts
│   │   │   │   ├── pagination.ts
│   │   │   │   ├── pagination.types.ts
│   │   │   │   └── response.codes.ts
│   │   │   ├── money/
│   │   │   │   ├── arithmetic.ts
│   │   │   │   └── currency.ts
│   │   │   ├── resources/
│   │   │   │   └── slug.ts
│   │   │   ├── security/
│   │   │   │   └── tokens.ts
│   │   │   ├── types/
│   │   │   │   └── express.d.ts
│   │   │   └── validation/
│   │   │       ├── input.ts
│   │   │       └── pos.schemas.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── test/
│   │   ├── integration/
│   │   │   ├── audit.integration.test.ts
│   │   │   ├── auth.integration.test.ts
│   │   │   ├── counter.integration.test.ts
│   │   │   └── tenant.integration.test.ts
│   │   ├── unit/
│   │   │   ├── api-response.test.ts
│   │   │   ├── http-errors.test.ts
│   │   │   ├── pagination.test.ts
│   │   │   ├── payment-security.test.ts
│   │   │   └── tax-calculator.test.ts
│   │   └── response-fixture.ts
│   ├── .dockerignore
│   ├── .env.example
│   ├── .gitignore
│   ├── Dockerfile
│   ├── package-lock.json
│   ├── package.json
│   ├── prisma.config.ts
│   ├── README.md
│   ├── tsconfig.build.json
│   └── tsconfig.json
├── docs/
│   ├── api/
│   │   ├── error-handling.md
│   │   ├── error-responses.md
│   │   ├── openapi.json
│   │   ├── pagination.md
│   │   ├── README.md
│   │   ├── response-codes.md
│   │   ├── response-exceptions.md
│   │   ├── response-format.md
│   │   └── routes.md
│   ├── architecture/
│   │   ├── modular-monolith.md
│   │   ├── module-boundaries.md
│   │   ├── multitenancy.md
│   │   ├── scalability.md
│   │   └── system-architecture.md
│   ├── audit/
│   │   ├── architecture/
│   │   │   ├── architecture-audit.md
│   │   │   └── current-folder-structure.md
│   │   ├── backend/
│   │   │   └── backend-audit.md
│   │   ├── database/
│   │   │   └── database-audit.md
│   │   ├── deployment/
│   │   │   └── production-launch-checklist.md
│   │   ├── frontend/
│   │   │   └── frontend-audit.md
│   │   ├── implementation/
│   │   │   ├── fin-001.md
│   │   │   └── fin-002.md
│   │   ├── integration/
│   │   │   ├── api-inventory.md
│   │   │   └── endpoint-consumer-matrix.md
│   │   ├── mobile/
│   │   │   └── mobile-audit.md
│   │   ├── payments/
│   │   │   └── payment-audit.md
│   │   ├── saas/
│   │   │   └── saas-audit.md
│   │   ├── scalability/
│   │   │   └── performance-audit.md
│   │   ├── security/
│   │   │   ├── authorization-matrix.md
│   │   │   └── security-findings.md
│   │   ├── testing/
│   │   │   └── verification.md
│   │   ├── development-roadmap.md
│   │   ├── documentation-audit.md
│   │   ├── executive-summary.md
│   │   ├── implementation-matrix.md
│   │   ├── launch-blockers.md
│   │   ├── project-status.md
│   │   ├── README.md
│   │   ├── remaining-tasks.json
│   │   └── remaining-tasks.md
│   ├── backend/
│   │   ├── authentication.md
│   │   ├── error-handling.md
│   │   ├── global-response-architecture.md
│   │   ├── modules.md
│   │   └── setup.md
│   ├── database/
│   │   ├── migrations.md
│   │   ├── relationships.md
│   │   └── schema.md
│   ├── deployment/
│   │   ├── development.md
│   │   ├── docker.md
│   │   └── production.md
│   ├── frontend/
│   │   ├── api-integration.md
│   │   ├── feature-architecture.md
│   │   ├── setup.md
│   │   └── state-management.md
│   ├── mobile/
│   │   ├── android.md
│   │   ├── api-integration.md
│   │   ├── feature-architecture.md
│   │   ├── ios.md
│   │   └── setup.md
│   ├── payments/
│   │   ├── architecture.md
│   │   ├── credential-security.md
│   │   ├── esewa.md
│   │   ├── fonepay.md
│   │   ├── khalti.md
│   │   ├── merchant-configuration.md
│   │   └── nepalpay.md
│   ├── preview/
│   │   └── cafe-pos-role-dashboards.html
│   ├── refactoring/
│   │   ├── api-response-inventory.md
│   │   ├── api-response-migration.md
│   │   ├── changed-files.md
│   │   ├── code-review.md
│   │   ├── file-moves.md
│   │   ├── implementation-phases.md
│   │   ├── known-limitations.md
│   │   ├── migration-plan.md
│   │   ├── validation-results.json
│   │   └── validation-results.md
│   ├── security/
│   │   ├── authorization.md
│   │   ├── secrets-management.md
│   │   └── tenant-isolation.md
│   ├── structure/
│   │   ├── backend.md
│   │   ├── docs.md
│   │   ├── frontend.md
│   │   ├── mobile.md
│   │   ├── project.md
│   │   └── README.md
│   ├── testing/
│   │   ├── backend-testing.md
│   │   ├── frontend-testing.md
│   │   └── mobile-testing.md
│   ├── billing.md
│   ├── build-plan-and-role-dashboards.md
│   ├── counter-pilot.md
│   ├── delivery-and-testing.md
│   ├── local-operations.md
│   └── README.md
├── frontend/
│   ├── public/
│   │   └── images/
│   │       └── cafe-login.jpg
│   ├── src/
│   │   ├── app/
│   │   │   ├── layouts/
│   │   │   │   ├── kitchen-layout.tsx
│   │   │   │   ├── layout-shared.tsx
│   │   │   │   ├── platform-admin-layout.tsx
│   │   │   │   ├── tenant-layout.tsx
│   │   │   │   └── waiter-layout.tsx
│   │   │   ├── providers/
│   │   │   │   ├── root-providers.tsx
│   │   │   │   └── theme-provider.tsx
│   │   │   ├── router/
│   │   │   │   ├── index.tsx
│   │   │   │   ├── outlet-navigation.ts
│   │   │   │   ├── permission-route.tsx
│   │   │   │   ├── protected-route.tsx
│   │   │   │   ├── routes.ts
│   │   │   │   └── workspace-access.ts
│   │   │   └── App.tsx
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── kpi-card.tsx
│   │   │   │   ├── page-header.tsx
│   │   │   │   └── theme-toggle.tsx
│   │   │   ├── data-table/
│   │   │   │   └── records-table.tsx
│   │   │   ├── dialogs/
│   │   │   │   ├── action-modal.tsx
│   │   │   │   └── operation-dialog.tsx
│   │   │   ├── sidebar/
│   │   │   │   └── workspace-sidebar.tsx
│   │   │   └── ui/
│   │   │       ├── accordion.tsx
│   │   │       ├── alert-dialog.tsx
│   │   │       ├── alert.tsx
│   │   │       ├── aspect-ratio.tsx
│   │   │       ├── attachment.tsx
│   │   │       ├── avatar.tsx
│   │   │       ├── badge.tsx
│   │   │       ├── breadcrumb.tsx
│   │   │       ├── bubble.tsx
│   │   │       ├── button-group.tsx
│   │   │       ├── button.tsx
│   │   │       ├── calendar.tsx
│   │   │       ├── card.tsx
│   │   │       ├── carousel.tsx
│   │   │       ├── chart.tsx
│   │   │       ├── checkbox.tsx
│   │   │       ├── code-block.tsx
│   │   │       ├── collapsible.tsx
│   │   │       ├── combobox.tsx
│   │   │       ├── command.tsx
│   │   │       ├── context-menu.tsx
│   │   │       ├── dialog.tsx
│   │   │       ├── direction.tsx
│   │   │       ├── drawer.tsx
│   │   │       ├── dropdown-menu.tsx
│   │   │       ├── empty.tsx
│   │   │       ├── field.tsx
│   │   │       ├── hover-card.tsx
│   │   │       ├── input-group.tsx
│   │   │       ├── input-otp.tsx
│   │   │       ├── input.tsx
│   │   │       ├── item.tsx
│   │   │       ├── kbd.tsx
│   │   │       ├── label.tsx
│   │   │       ├── marker.tsx
│   │   │       ├── menubar.tsx
│   │   │       ├── message-scroller.tsx
│   │   │       ├── message.tsx
│   │   │       ├── native-select.tsx
│   │   │       ├── navigation-menu.tsx
│   │   │       ├── pagination.tsx
│   │   │       ├── popover.tsx
│   │   │       ├── progress.tsx
│   │   │       ├── questionnaire.tsx
│   │   │       ├── radio-group.tsx
│   │   │       ├── resizable.tsx
│   │   │       ├── scroll-area.tsx
│   │   │       ├── select.tsx
│   │   │       ├── separator.tsx
│   │   │       ├── sheet.tsx
│   │   │       ├── sidebar.tsx
│   │   │       ├── skeleton.tsx
│   │   │       ├── slider.tsx
│   │   │       ├── spinner.tsx
│   │   │       ├── switch.tsx
│   │   │       ├── table.tsx
│   │   │       ├── tabs.tsx
│   │   │       ├── textarea.tsx
│   │   │       ├── toast.tsx
│   │   │       ├── toggle-group.tsx
│   │   │       ├── toggle.tsx
│   │   │       ├── tooltip.tsx
│   │   │       └── trace.tsx
│   │   ├── config/
│   │   │   └── constants.ts
│   │   ├── features/
│   │   │   ├── audit/
│   │   │   │   ├── api/
│   │   │   │   │   └── audit.api.ts
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-audit.ts
│   │   │   │   ├── pages/
│   │   │   │   │   └── audit-page.tsx
│   │   │   │   └── types/
│   │   │   │       └── audit.types.ts
│   │   │   ├── auth/
│   │   │   │   ├── api/
│   │   │   │   │   └── auth.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   ├── portal-header.tsx
│   │   │   │   │   ├── sign-out-action.tsx
│   │   │   │   │   └── sign-up-form.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-session.ts
│   │   │   │   ├── pages/
│   │   │   │   │   ├── sign-in.tsx
│   │   │   │   │   └── unauthorized-page.tsx
│   │   │   │   ├── schemas/
│   │   │   │   │   └── sign-in.validation.ts
│   │   │   │   ├── state/
│   │   │   │   │   └── auth.store.ts
│   │   │   │   └── types/
│   │   │   │       ├── credentials.types.ts
│   │   │   │       └── session.types.ts
│   │   │   ├── billing/
│   │   │   │   ├── api/
│   │   │   │   │   ├── billing.api.ts
│   │   │   │   │   ├── fiscal.api.ts
│   │   │   │   │   └── receipts.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   ├── bill-plan.tsx
│   │   │   │   │   ├── fiscal-preview.tsx
│   │   │   │   │   └── receipt-dialog.tsx
│   │   │   │   ├── pages/
│   │   │   │   │   ├── billing-page.tsx
│   │   │   │   │   └── fiscal-page.tsx
│   │   │   │   └── types/
│   │   │   │       ├── billing.types.ts
│   │   │   │       ├── fiscal.types.ts
│   │   │   │       └── receipt.types.ts
│   │   │   ├── cash-register/
│   │   │   │   ├── components/
│   │   │   │   │   └── drawer-control.tsx
│   │   │   │   ├── pages/
│   │   │   │   │   └── daybook-page.tsx
│   │   │   │   └── types/
│   │   │   │       └── register.types.ts
│   │   │   ├── catalog/
│   │   │   │   ├── pages/
│   │   │   │   │   └── menu-page.tsx
│   │   │   │   └── types/
│   │   │   │       └── menu.types.ts
│   │   │   ├── dashboards/
│   │   │   │   ├── api/
│   │   │   │   │   └── dashboard.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   └── owner-charts.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-dashboard.ts
│   │   │   │   ├── pages/
│   │   │   │   │   ├── dashboards-page.tsx
│   │   │   │   │   ├── manager-dashboard.tsx
│   │   │   │   │   └── owner-dashboard.tsx
│   │   │   │   └── types/
│   │   │   │       └── dashboard.types.ts
│   │   │   ├── devices/
│   │   │   │   └── api/
│   │   │   │       └── devices.api.ts
│   │   │   ├── equipment/
│   │   │   │   └── pages/
│   │   │   │       └── equipment-page.tsx
│   │   │   ├── guest-ordering/
│   │   │   │   ├── api/
│   │   │   │   │   └── guest.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   └── guest-floor.tsx
│   │   │   │   └── pages/
│   │   │   │       └── guest-page.tsx
│   │   │   ├── inventory/
│   │   │   │   └── pages/
│   │   │   │       └── inventory-page.tsx
│   │   │   ├── kitchen/
│   │   │   │   ├── pages/
│   │   │   │   │   ├── expo-page.tsx
│   │   │   │   │   ├── kitchen-display-page.tsx
│   │   │   │   │   └── prep-page.tsx
│   │   │   │   └── types/
│   │   │   │       └── prep.types.ts
│   │   │   ├── orders/
│   │   │   │   ├── components/
│   │   │   │   │   └── held-orders.tsx
│   │   │   │   ├── pages/
│   │   │   │   │   └── fulfillment-page.tsx
│   │   │   │   └── types/
│   │   │   │       └── line.types.ts
│   │   │   ├── outlets/
│   │   │   │   ├── api/
│   │   │   │   │   └── outlets.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   ├── outlet-management.tsx
│   │   │   │   │   └── outlet-table.tsx
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-outlets.ts
│   │   │   │   └── types/
│   │   │   │       └── outlet.types.ts
│   │   │   ├── payments/
│   │   │   │   ├── api/
│   │   │   │   │   ├── merchant-config.api.ts
│   │   │   │   │   └── payments.api.ts
│   │   │   │   ├── components/
│   │   │   │   │   ├── checkout/
│   │   │   │   │   │   └── gateway-checkout-dialog.tsx
│   │   │   │   │   ├── gateways/
│   │   │   │   │   │   └── gateways-panel.tsx
│   │   │   │   │   └── refund-dialog.tsx
│   │   │   │   ├── pages/
│   │   │   │   │   ├── customer-checkout-page.tsx
│   │   │   │   │   └── settlements-page.tsx
│   │   │   │   └── types/
│   │   │   │       ├── checkout.types.ts
│   │   │   │       └── merchant-config.types.ts
│   │   │   ├── platform/
│   │   │   │   ├── api/
│   │   │   │   │   └── platform.api.ts
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-platform.ts
│   │   │   │   ├── pages/
│   │   │   │   │   └── platform-admin-dashboard.tsx
│   │   │   │   └── types/
│   │   │   │       └── platform.types.ts
│   │   │   ├── pos/
│   │   │   │   ├── api/
│   │   │   │   │   └── counter.api.ts
│   │   │   │   ├── hooks/
│   │   │   │   │   └── use-counter.ts
│   │   │   │   ├── pages/
│   │   │   │   │   ├── cashier-pos-page.tsx
│   │   │   │   │   └── counter-page.tsx
│   │   │   │   ├── state/
│   │   │   │   │   └── pos.store.ts
│   │   │   │   ├── types/
│   │   │   │   │   └── sale.types.ts
│   │   │   │   └── utils/
│   │   │   │       └── counter-access.ts
│   │   │   ├── procurement/
│   │   │   │   └── pages/
│   │   │   │       └── procurement-page.tsx
│   │   │   ├── reports/
│   │   │   │   ├── api/
│   │   │   │   │   ├── reports.api.ts
│   │   │   │   │   └── sales.api.ts
│   │   │   │   └── pages/
│   │   │   │       ├── finance-page.tsx
│   │   │   │       └── outlet-summary-page.tsx
│   │   │   ├── staff/
│   │   │   │   ├── api/
│   │   │   │   │   └── staff.api.ts
│   │   │   │   └── pages/
│   │   │   │       ├── redeem-staff.tsx
│   │   │   │       └── staff-page.tsx
│   │   │   ├── system/
│   │   │   │   ├── api/
│   │   │   │   │   └── system.api.ts
│   │   │   │   └── hooks/
│   │   │   │       └── use-service-readiness.ts
│   │   │   ├── tables/
│   │   │   │   └── pages/
│   │   │   │       ├── floor-page.tsx
│   │   │   │       └── waiter-dashboard-page.tsx
│   │   │   └── tenants/
│   │   │       ├── api/
│   │   │       │   └── business.api.ts
│   │   │       ├── components/
│   │   │       │   └── business-branding-panel.tsx
│   │   │       ├── hooks/
│   │   │       │   └── use-business.ts
│   │   │       └── types/
│   │   │           └── business.types.ts
│   │   ├── hooks/
│   │   │   ├── use-highlighted-code.ts
│   │   │   └── use-mobile.ts
│   │   ├── lib/
│   │   │   ├── api-error.ts
│   │   │   ├── api.ts
│   │   │   ├── cookies.ts
│   │   │   ├── highlighter.tsx
│   │   │   ├── money.ts
│   │   │   ├── permissions.ts
│   │   │   ├── query-client.ts
│   │   │   └── utils.ts
│   │   ├── shared/
│   │   │   └── api/
│   │   │       ├── api-error.types.ts
│   │   │       ├── api-response.types.ts
│   │   │       ├── index.ts
│   │   │       ├── pagination.types.ts
│   │   │       └── response-parser.ts
│   │   ├── index.css
│   │   └── main.tsx
│   ├── test/
│   │   ├── api-response.test.ts
│   │   └── money.test.ts
│   ├── components.json
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   ├── skills-lock.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── infrastructure/
│   ├── docker/
│   │   └── web.Dockerfile
│   ├── nginx/
│   │   └── cafe-pos.conf
│   └── scripts/
│       └── generate-structure.py
├── .dockerignore
├── .editorconfig
├── .env.example
├── .gitignore
├── CAFE_POS_DEVELOPMENT_SPEC.md
├── docker-compose.yml
├── PAYMENT_REFACTOR.md
├── README.md
└── skills-lock.json
```
