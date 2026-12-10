# Cafe POS — Financial & SaaS Metric Definitions

| Metric | Source | Formula / Rule | Zero / Missing Handling |
|---|---|---|---|
| Gross sales | `invoices` / `bills` | Recorded sales before discounts & refunds | `0` if no sales in period |
| Net sales | `invoices` | Recognized sales after discounts & refunds | `0` if no sales in period |
| Collections | `payments` | Confirmed payment receipts in period | `0` if none |
| Average order value | `invoices` | `netSalesMinor / completedOrders` | `0` when `completedOrders === 0` |
| MRR | `business_subscriptions` (`status = 'active'`) | Sum of `amount_minor` normalized (`yearly / 12`, `quarterly / 3`, `monthly / 1`) | `0` if no active paid subs |
| ARR | `MRR` | `mrrMinor * 12` | `0` when `mrrMinor === 0` |
| Churn rate | `business_subscriptions` | `cancelled / (active + cancelled) * 100` | `null` (displayed as unavailable) when denom = 0 |
| Trial conversion | `business_subscriptions` | `active / (active + trialing) * 100` | `null` (displayed as unavailable) when denom = 0 |
