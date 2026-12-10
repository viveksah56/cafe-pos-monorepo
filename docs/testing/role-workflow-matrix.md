# Role workflow matrix

| Role | Browser coverage | Related API evidence |
| --- | --- | --- |
| Platform administrator | Default dashboard, tenant suspension and activation, subscription administration | Platform overview and plans |
| Business owner | Default dashboard, allowed second outlet and foreign outlet denial | Outlet and staff listing, invitation acceptance, foreign membership denial, merchant methods and scoped reports |
| Outlet manager | Assigned dashboard, daybook navigation and persisted cash sale in the outlet report | Cash report totals, CSV and foreign report denial |
| Cashier | Cash drawer, product selection and quantity, cash change and receipt, eSewa QR, Khalti timeout and review | Cash and verification replay, pending and terminal payment state, outlet and credential denial |
| Waiter | Dining floor, seat a table and send an order to preparation | Real floor and order requests through the browser |
| Barista | Preparation navigation and ticket progression | Real station and ticket requests through the browser |
| Stock clerk | Stock count, movement history and purchase-order workspace | Stock items and platform denial |
| New trial owner | Creates a tenant, selects a published plan and starts a trial | Usage and quota enforcement also covered by the entitlement integration suite |
| Expired trial owner | Subscription status, usage and invoice history | Entitlements, scoped usage and direct sale denial |

Synthetic finance and expeditor accounts are available for further scenarios. Current viewport coverage checks navigation, search, keyboard dialog focus restoration and horizontal overflow. Full cash checkout is exercised on desktop Chromium.
