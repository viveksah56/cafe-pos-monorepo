import 'package:material_ui/material_ui.dart';

import '../tokens/app_colors.dart';
import '../tokens/app_radius.dart';

enum AppStatusTone { success, warning, danger, info, neutral }

class AppStatusBadge extends StatelessWidget {
  const AppStatusBadge({
    super.key,
    required this.label,
    this.tone = AppStatusTone.neutral,
  });

  final String label;
  final AppStatusTone tone;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final (fg, icon) = switch (tone) {
      AppStatusTone.success => (
        dark ? AppColors.successDark : AppColors.successLight,
        Icons.check_circle_outline,
      ),
      AppStatusTone.warning => (
        dark ? AppColors.warningDark : AppColors.warningLight,
        Icons.schedule,
      ),
      AppStatusTone.danger => (
        dark ? AppColors.dangerDark : AppColors.dangerLight,
        Icons.error_outline,
      ),
      AppStatusTone.info => (
        dark ? AppColors.infoDark : AppColors.infoLight,
        Icons.info_outline,
      ),
      AppStatusTone.neutral => (
        Theme.of(context).colorScheme.onSurfaceVariant,
        Icons.circle_outlined,
      ),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: fg.withValues(alpha: 0.14),
        borderRadius: AppRadius.badge,
        border: Border.all(color: fg.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: fg),
          const SizedBox(width: 4),
          Text(
            label,
            style: Theme.of(context).textTheme.labelSmall
                ?.copyWith(color: fg, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}
