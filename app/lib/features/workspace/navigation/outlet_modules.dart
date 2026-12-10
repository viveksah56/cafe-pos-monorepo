import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

import 'package:cafepos_mobile/features/pos/presentation/counter_page.dart';
import 'package:cafepos_mobile/features/equipment/presentation/mobile_equipment_page.dart';
import 'package:cafepos_mobile/features/catalog/presentation/mobile_menu_page.dart';
import 'package:cafepos_mobile/features/kitchen/presentation/mobile_handoff_page.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_billing_page.dart';
import 'package:cafepos_mobile/features/cash_register/presentation/mobile_daybook_page.dart';
import 'package:cafepos_mobile/features/reports/presentation/mobile_sales_pages.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_fiscal_page.dart';
import 'package:cafepos_mobile/features/payments/presentation/mobile_settlements_page.dart';
import 'package:cafepos_mobile/features/payments/presentation/mobile_payment_review_page.dart';
import 'package:cafepos_mobile/features/tables/presentation/mobile_floor_page.dart';
import 'package:cafepos_mobile/features/orders/presentation/mobile_fulfillment_page.dart';
import 'package:cafepos_mobile/features/payments/presentation/mobile_gateways_page.dart';
import 'package:cafepos_mobile/features/inventory/presentation/mobile_inventory_page.dart';
import 'package:cafepos_mobile/features/procurement/presentation/mobile_purchasing_page.dart';
import 'package:cafepos_mobile/features/inventory/presentation/mobile_transfers_page.dart';
import 'package:cafepos_mobile/features/kitchen/presentation/prep_page.dart';

enum OutletModule {
  counter(
    'Cash counter',
    'Orders, checkout and drawer',
    Icons.point_of_sale_outlined,
    'Service',
    [
      'drawer.view',
      'catalog.read',
      'order.create',
      'order.send',
      'payment.capture_cash',
      'invoice.issue',
    ],
  ),
  floor(
    'Dining floor',
    'Tables, guest orders and reservations',
    Icons.table_restaurant_outlined,
    'Service',
    ['floor.view'],
  ),
  prep(
    'Preparation board',
    'Station queues and tickets',
    Icons.restaurant_outlined,
    'Service',
    ['station.view', 'ticket.view'],
  ),
  handoff(
    'Handoff',
    'Release prepared orders',
    Icons.shopping_bag_outlined,
    'Service',
    ['ticket.view', 'order.fulfill'],
  ),
  scheduled(
    'Scheduled orders',
    'Pickup and delivery bookings',
    Icons.event_available_outlined,
    'Service',
    ['order.view'],
  ),
  billing(
    'Billing',
    'Bills, payments and receipts',
    Icons.credit_card_outlined,
    'Finance',
    ['bill.view'],
  ),
  daybook(
    'Daybook and drawer',
    'Payment totals and cash count',
    Icons.account_balance_wallet_outlined,
    'Finance',
    ['drawer.view'],
  ),
  history(
    'Receipts and drawers',
    'Past receipts, refunds and drawers',
    Icons.receipt_long_outlined,
    'Finance',
    [],
  ),
  sales(
    'Sales reports',
    'Daily cash collections and refunds',
    Icons.bar_chart_outlined,
    'Finance',
    ['reports.sales.read'],
  ),
  paymentReview(
    'Payment review',
    'Unresolved provider payments',
    Icons.credit_card_outlined,
    'Finance',
    ['payment.review'],
  ),
  settlements(
    'Settlements',
    'Reconcile electronic deposits',
    Icons.account_balance_outlined,
    'Finance',
    ['finance.settle'],
  ),
  gateways(
    'Payment gateways',
    'Outlet merchant profiles',
    Icons.qr_code_2_outlined,
    'Finance',
    ['outlet.settings.view'],
  ),
  fiscal(
    'Fiscal documents',
    'Invoices, credit notes and CBMS',
    Icons.description_outlined,
    'Finance',
    ['fiscal.view'],
  ),
  inventory(
    'Inventory',
    'Stock, counts, waste and recipes',
    Icons.inventory_2_outlined,
    'Stock and setup',
    ['stock.view'],
  ),
  transfers(
    'Stock transfers',
    'Dispatch and receive inventory',
    Icons.local_shipping_outlined,
    'Stock and setup',
    ['stock.view'],
  ),
  purchasing(
    'Purchasing',
    'Suppliers, orders and receiving',
    Icons.shopping_cart_outlined,
    'Stock and setup',
    ['purchase.view'],
  ),
  menu(
    'Outlet menu',
    'Products and availability',
    Icons.menu_book_outlined,
    'Stock and setup',
    ['catalog.read', 'catalog.availability.manage'],
  ),
  equipment(
    'Equipment',
    'Registers, stations and devices',
    Icons.devices_other_outlined,
    'Stock and setup',
    ['register.manage', 'station.view'],
  );

  const OutletModule(
    this.title,
    this.subtitle,
    this.icon,
    this.group,
    this.permissions,
  );
  final String title;
  final String subtitle;
  final IconData icon;
  final String group;
  final List<String> permissions;

  bool allows(StaffSession session, String outlet) {
    if (!session.can('outlet.read') || !session.outletSlugs.contains(outlet)) {
      return false;
    }
    return this == history
        ? session.can('drawer.view') || session.can('invoice.view')
        : permissions.every(session.can);
  }

  Widget page(
    CafeApi api,
    StaffSession session,
    String outlet, {
    String? date,
  }) => switch (this) {
    counter => MobileCounterPage(api: api, session: session, outlet: outlet),
    floor => MobileFloorPage(api: api, session: session, outlet: outlet),
    prep => PrepPage(api: api, session: session, outlet: outlet),
    handoff => MobileHandoffPage(api: api, session: session, outlet: outlet),
    scheduled => MobileFulfillmentPage(
      api: api,
      session: session,
      outlet: outlet,
    ),
    billing => MobileBillingPage(api: api, session: session, outlet: outlet),
    daybook => MobileDaybookPage(api: api, session: session, outlet: outlet),
    history => MobileHistoryPage(api: api, session: session, outlet: outlet),
    sales => MobileSalesPage(
      api: api,
      session: session,
      outlet: outlet,
      businessDate: date,
    ),
    paymentReview => MobilePaymentReviewPage(api: api, outlet: outlet),
    settlements => MobileSettlementsPage(
      api: api,
      session: session,
      outlet: outlet,
      businessDate: date!,
    ),
    gateways => MobileGatewaysPage(api: api, session: session, outlet: outlet),
    fiscal => MobileFiscalPage(api: api, session: session, outlet: outlet),
    inventory => MobileInventoryPage(
      api: api,
      session: session,
      outlet: outlet,
    ),
    transfers => MobileTransfersPage(
      api: api,
      session: session,
      outlet: outlet,
    ),
    purchasing => MobilePurchasingPage(
      api: api,
      session: session,
      outlet: outlet,
    ),
    menu => MobileMenuPage(api: api, session: session, outlet: outlet),
    equipment => MobileEquipmentPage(
      api: api,
      session: session,
      outlet: outlet,
    ),
  };

  Future<void> open(
    BuildContext context,
    CafeApi api,
    StaffSession session,
    String outlet, {
    String? businessDate,
  }) async {
    if (!allows(session, outlet)) return;
    try {
      final date = this == settlements && businessDate == null
          ? (await api.outlet(outlet)).businessDate
          : businessDate;
      if (!context.mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          settings: RouteSettings(name: '/outlets/$outlet/$name'),
          builder: (_) => page(api, session, outlet, date: date),
        ),
      );
    } on CafeApiException catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    }
  }
}
