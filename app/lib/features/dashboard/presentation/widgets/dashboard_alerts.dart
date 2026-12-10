import 'package:material_ui/material_ui.dart';
import 'package:cafepos_mobile/core/design_system/components/app_status_badge.dart';
import 'package:cafepos_mobile/core/design_system/tokens/app_spacing.dart';

class DashboardAlertItem {
  const DashboardAlertItem({
    required this.title,
    required this.description,
    required this.tone,
  });

  final String title;
  final String description;
  final AppStatusTone tone;
}

class DashboardAlertsList extends StatelessWidget {
  const DashboardAlertsList({super.key, required this.alerts});

  final List<DashboardAlertItem> alerts;

  @override
  Widget build(BuildContext context) {
    if (alerts.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: AppSpacing.sm),
        child: Text('No active operational alerts.'),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final alert in alerts)
          Card(
            margin: const EdgeInsets.only(bottom: AppSpacing.sm),
            child: ListTile(
              title: Row(
                children: [
                  AppStatusBadge(label: alert.tone.name, tone: alert.tone),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(child: Text(alert.title)),
                ],
              ),
              subtitle: Padding(
                padding: const EdgeInsets.only(top: AppSpacing.xs),
                child: Text(alert.description),
              ),
            ),
          ),
      ],
    );
  }
}
