ALTER TABLE purchase_lines ADD COLUMN received_quantity integer NOT NULL DEFAULT 0,
  ADD CONSTRAINT purchase_lines_received_quantity_check CHECK (received_quantity BETWEEN 0 AND quantity);

UPDATE purchase_lines AS line
SET received_quantity = line.quantity
FROM purchase_orders AS purchase
WHERE purchase.slug = line.purchase_slug AND purchase.status = 'received';
