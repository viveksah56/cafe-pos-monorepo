import 'package:material_ui/material_ui.dart';

abstract final class AppRadius {
  static const double sm = 8;
  static const double md = 10;
  static const double lg = 14;
  static const double xl = 18;

  static final BorderRadius card = BorderRadius.circular(lg);
  static final BorderRadius control = BorderRadius.circular(lg);
  static final BorderRadius badge = BorderRadius.circular(999);
}
