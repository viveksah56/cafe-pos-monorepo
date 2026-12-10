part of 'package:cafepos_mobile/core/api/cafe_api.dart';

extension ReportsApi on CafeApi {
  Future<PosJson> dashboard(String? outlet) => staffRead(
    '/dashboards/summary${outlet == null ? '' : '?outletSlug=${Uri.encodeQueryComponent(outlet)}'}',
  );

  Future<List<PosJson>> outletSummary(String from, String through) => _readRows(
    '/reports/outlet-summary?from=${Uri.encodeQueryComponent(from)}&to=${Uri.encodeQueryComponent(through)}',
  );
}
