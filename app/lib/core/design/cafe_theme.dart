import 'package:material_ui/material_ui.dart';
import 'package:cafepos_mobile/core/design_system/theme/app_theme.dart';
import 'package:cafepos_mobile/core/design_system/tokens/app_colors.dart';

const coffee = AppColors.coffee;
const cream = AppColors.creamCanvas;
const clay = AppColors.clayLight;
const leaf = AppColors.successLight;
const cafePhoto = 'assets/images/cafe-login.jpg';

ThemeData cafeTheme({Brightness brightness = Brightness.light}) =>
    brightness == Brightness.dark ? AppTheme.dark() : AppTheme.light();
