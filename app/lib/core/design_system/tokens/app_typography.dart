import 'package:material_ui/material_ui.dart';

abstract final class AppTypography {
  static TextTheme applyTo(TextTheme base, ColorScheme colors) {
    final text = base.apply(
      bodyColor: colors.onSurface,
      displayColor: colors.onSurface,
    );
    return text.copyWith(
      headlineMedium: text.headlineMedium?.copyWith(
        fontSize: 32,
        height: 1.13,
        fontWeight: FontWeight.w700,
        letterSpacing: -1.1,
      ),
      headlineSmall: text.headlineSmall?.copyWith(
        fontSize: 24,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.6,
      ),
      titleLarge: text.titleLarge?.copyWith(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        letterSpacing: -0.3,
      ),
      titleMedium: text.titleMedium?.copyWith(
        fontSize: 16,
        fontWeight: FontWeight.w700,
      ),
    );
  }
}
