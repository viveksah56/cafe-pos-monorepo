import 'package:cafepos_mobile/features/pos/data/models/counter_models.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('held cart restores current prices and rejects unavailable options', () {
    const menu = [
      CounterProduct(
        'latte',
        'Latte',
        'Coffee',
        18000,
        [CounterOption('large', 'Large', 22000)],
        [CounterOption('oat-milk', 'Oat milk', 2000)],
      ),
    ];
    final saved = {
      'productSlug': 'latte',
      'quantity': 2,
      'variantSlug': 'large',
      'modifierOptionSlugs': ['oat-milk'],
      'notes': 'Warm',
    };
    final restored = CounterLine.restore(saved, menu);
    expect(restored.total, 48000);
    expect(restored.json, saved);
    expect(
      () => CounterLine.restore({...saved, 'variantSlug': 'removed'}, menu),
      throwsFormatException,
    );
  });
}
