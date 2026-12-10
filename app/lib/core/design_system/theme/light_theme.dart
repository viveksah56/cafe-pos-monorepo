import 'package:material_ui/material_ui.dart';

import '../tokens/app_colors.dart';
import '../tokens/app_radius.dart';
import '../tokens/app_spacing.dart';
import '../tokens/app_typography.dart';

ThemeData buildLightTheme() {
  final base = ColorScheme.fromSeed(
    seedColor: AppColors.clayLight,
    brightness: Brightness.light,
  );
  final colors = base.copyWith(
    primary: AppColors.clayLight,
    onPrimary: const Color(0xffffffff),
    primaryContainer: const Color(0xffdceee6),
    onPrimaryContainer: const Color(0xff194c41),
    secondary: AppColors.successLight,
    secondaryContainer: const Color(0xffe1eeef),
    onSecondaryContainer: const Color(0xff294b4d),
    surface: AppColors.creamSurface,
    onSurface: AppColors.coffee,
    onSurfaceVariant: const Color(0xff4e6264),
    outline: const Color(0xff688184),
    outlineVariant: AppColors.creamBorder,
  );
  final theme = ThemeData(
    useMaterial3: true,
    colorScheme: colors,
    scaffoldBackgroundColor: AppColors.creamCanvas,
  );
  return theme.copyWith(
    textTheme: AppTypography.applyTo(theme.textTheme, colors),
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.creamCanvas,
      foregroundColor: colors.onSurface,
      surfaceTintColor: Colors.transparent,
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: colors.surface,
      indicatorColor: colors.secondaryContainer,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size(AppSpacing.minTouchTarget, 52),
        shape: RoundedRectangleBorder(borderRadius: AppRadius.control),
      ),
    ),
    inputDecorationTheme: InputDecorationThemeData(
      filled: true,
      fillColor: colors.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: OutlineInputBorder(borderRadius: AppRadius.control),
      enabledBorder: OutlineInputBorder(
        borderRadius: AppRadius.control,
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
    ),
  );
}
