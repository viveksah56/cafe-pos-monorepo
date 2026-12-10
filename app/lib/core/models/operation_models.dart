import '../config/app_constants.dart';

typedef PosJson = Map<String, dynamic>;

String rowSlug(PosJson row) => row['slug'] as String;
int rowInt(PosJson row, String key) => row[key] as int;
String rowText(PosJson row, String key) => row[key] as String;

List<PosJson> objectList(Object? value) => (value as List).cast<PosJson>();

String npr(int paisa) => '$defaultCurrency ${(paisa / 100).toStringAsFixed(2)}';

int? parsePaisa(String input) {
  final clean = input.trim();
  if (!RegExp(r'^\d{1,8}(\.\d{1,2})?$').hasMatch(clean)) return null;
  final parts = clean.split('.');
  final whole = int.parse(parts.first) * 100;
  final fraction = parts.length > 1 ? int.parse(parts[1].padRight(2, '0')) : 0;
  final total = whole + fraction;
  return total <= 2147483647 ? total : null;
}
