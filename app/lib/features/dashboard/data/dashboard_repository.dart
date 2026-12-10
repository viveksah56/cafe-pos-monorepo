import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

class DashboardRepository {
  const DashboardRepository(this.api);

  final CafeApi api;

  Future<PosJson> fetchSummary({
    String? outletSlug,
    String range = 'today',
  }) async {
    final uri = Uri(
      path: '/dashboards/summary',
      queryParameters: {
        'range': range,
        if (outletSlug != null && outletSlug.isNotEmpty)
          'outletSlug': outletSlug,
      },
    );
    return api.staffRead(uri.toString());
  }

  Future<PosJson> fetchRoleSummary({String? outletSlug}) async {
    final uri = Uri(
      path: '/dashboards/role-summary',
      queryParameters: {
        if (outletSlug != null && outletSlug.isNotEmpty)
          'outletSlug': outletSlug,
      },
    );
    return api.staffRead(uri.toString());
  }
}
