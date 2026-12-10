import 'package:cafepos_mobile/core/models/operation_models.dart';

final class CounterOption {
  const CounterOption(this.slug, this.name, this.price);
  factory CounterOption.fromJson(PosJson json) => CounterOption(
    json['slug'] as String,
    json['name'] as String,
    json['pricePaisa'] as int,
  );
  final String slug;
  final String name;
  final int price;
}

final class CounterProduct {
  const CounterProduct(
    this.slug,
    this.name,
    this.category,
    this.price,
    this.variants,
    this.modifiers,
  );
  factory CounterProduct.fromJson(PosJson json) => CounterProduct(
    json['slug'] as String,
    json['name'] as String,
    json['category'] as String,
    json['basePricePaisa'] as int,
    objectList(json['variants']).map(CounterOption.fromJson).toList(),
    objectList(json['modifiers']).map(CounterOption.fromJson).toList(),
  );
  final String slug;
  final String name;
  final String category;
  final int price;
  final List<CounterOption> variants;
  final List<CounterOption> modifiers;
}

final class CounterLine {
  const CounterLine(
    this.product,
    this.variant,
    this.modifiers,
    this.notes,
    this.quantity,
  );
  factory CounterLine.restore(PosJson row, List<CounterProduct> menu) {
    final product = menu
        .where((item) => item.slug == row['productSlug'])
        .firstOrNull;
    final variantSlug = row['variantSlug'] as String?;
    final optionSlugs = List<String>.from(
      row['modifierOptionSlugs'] as List? ?? [],
    );
    final variant = product?.variants
        .where((option) => option.slug == variantSlug)
        .firstOrNull;
    final modifiers = product?.modifiers
        .where((option) => optionSlugs.contains(option.slug))
        .toList();
    if (product == null ||
        (variantSlug != null && variant == null) ||
        modifiers == null ||
        modifiers.length != optionSlugs.length) {
      throw const FormatException(
        'An item or option is no longer available in this outlet.',
      );
    }
    return CounterLine(
      product,
      variant,
      modifiers,
      row['notes'] as String? ?? '',
      rowInt(row, 'quantity'),
    );
  }
  final CounterProduct product;
  final CounterOption? variant;
  final List<CounterOption> modifiers;
  final String notes;
  final int quantity;
  int get total =>
      ((variant?.price ?? product.price) +
          modifiers.fold<int>(0, (sum, option) => sum + option.price)) *
      quantity;
  PosJson get json => {
    'productSlug': product.slug,
    'quantity': quantity,
    if (variant != null) 'variantSlug': variant!.slug,
    'modifierOptionSlugs': modifiers.map((option) => option.slug).toList(),
    if (notes.trim().isNotEmpty) 'notes': notes.trim(),
  };
}
