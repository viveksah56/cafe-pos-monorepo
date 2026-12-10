import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';

class CafeQr extends StatelessWidget {
  const CafeQr({super.key, required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final size = (MediaQuery.sizeOf(context).width - 132).clamp(80.0, 216.0);
    return Center(
      child: SizedBox.square(
        dimension: size,
        child: QrImageView(
          data: value,
          backgroundColor: Colors.white,
          padding: EdgeInsets.all(size / 12),
          semanticsLabel: label,
        ),
      ),
    );
  }
}
