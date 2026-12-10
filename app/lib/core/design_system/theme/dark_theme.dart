import 'package:material_ui/material_ui.dart';

import '../tokens/app_colors.dart';
import '../tokens/app_radius.dart';
import '../tokens/app_spacing.dart';
import '../tokens/app_typography.dart';

ThemeData buildDarkTheme() {
  final base = ColorScheme.fromSeed(
    seedColor: AppColors.clayLight,
    brightness: Brightness.dark,
  );
  final colors = base.copyWith(
    primary: const Color(0xff90d9be),
    onPrimary: const Color(0xff102d25),
    primaryContainer: const Color(0xff2b423f),
    onPrimaryContainer: const Color(0xffddf6ec),
    secondary: const Color(0xff8ac7cc),
    secondaryContainer: const Color(0xff30484b),
    onSecondaryContainer: const Color(0xffdbf1f2),
    surface: AppColors.espressoSurface,
    onSurface: const Color(0xffedf4f1),
    onSurfaceVariant: const Color(0xffaebfbe),
    outline: const Color(0xff718789),
    outlineVariant: const Color(0xff34464c),
  );
  final theme = ThemeData(
    useMaterial3: true,
    colorScheme: colors,
    scaffoldBackgroundColor: AppColors.espressoCanvas,
  );
  return theme.copyWith(
    textTheme: AppTypography.applyTo(theme.textTheme, colors),
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.espressoCanvas,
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
