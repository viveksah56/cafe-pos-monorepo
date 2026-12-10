import 'package:cafepos_mobile/features/pos/data/models/counter_models.dart';
import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/models/operation_models.dart';

class CounterItemForm extends StatefulWidget {
  const CounterItemForm({super.key, required this.product});
  final CounterProduct product;

  @override
  State<CounterItemForm> createState() => CounterItemFormState();
}

class CounterItemFormState extends State<CounterItemForm> {
  final _notes = TextEditingController();
  final _modifiers = <CounterOption>{};
  CounterOption? _variant;
  int _quantity = 1;

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final product = widget.product;
    final line = CounterLine(
      product,
      _variant,
      _modifiers.toList(),
      _notes.text,
      _quantity,
    );
    return AlertDialog(
      title: Text(product.name),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (product.variants.isNotEmpty)
              DropdownButton<CounterOption>(
                value: _variant,
                hint: Text('Regular · ${npr(product.price)}'),
                isExpanded: true,
                items: [
                  DropdownMenuItem<CounterOption>(
                    value: null,
                    child: Text('Regular · ${npr(product.price)}'),
                  ),
                  for (final option in product.variants)
                    DropdownMenuItem(
                      value: option,
                      child: Text('${option.name} · ${npr(option.price)}'),
                    ),
                ],
                onChanged: (value) => setState(() => _variant = value),
              ),
            for (final option in product.modifiers)
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: Text('${option.name} + ${npr(option.price)}'),
                value: _modifiers.contains(option),
                onChanged: (checked) => setState(() {
                  if (checked == true) {
                    _modifiers.add(option);
                  } else {
                    _modifiers.remove(option);
                  }
                }),
              ),
            TextField(
              controller: _notes,
              maxLength: 500,
              decoration: const InputDecoration(labelText: 'Preparation notes'),
            ),
            Row(
              children: [
                IconButton(
                  onPressed: _quantity > 1
                      ? () => setState(() => _quantity--)
                      : null,
                  icon: const Icon(Icons.remove),
                  tooltip: 'Decrease quantity',
                ),
                Text('$_quantity'),
                IconButton(
                  onPressed: _quantity < 99
                      ? () => setState(() => _quantity++)
                      : null,
                  icon: const Icon(Icons.add),
                  tooltip: 'Increase quantity',
                ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(
            context,
            CounterLine(
              product,
              _variant,
              _modifiers.toList(),
              _notes.text,
              _quantity,
            ),
          ),
          child: Text('Add · ${npr(line.total)}'),
        ),
      ],
    );
  }
}
