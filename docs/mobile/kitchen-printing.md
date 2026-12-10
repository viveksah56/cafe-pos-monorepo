# Kitchen & Bar Ticket Printing

`KitchenTicketTemplate` and `KitchenPrintService` (`app/lib/features/kitchen/presentation/printing/`) generate preparation tickets from backend prep records:

- Supports `newOrder`, `modified`, `cancelled`, and `reprint` banners.
- Routes tickets by `stationSlug` to matching `kitchenTicket` or `barTicket` printers.
- Prevents accidental duplicate tickets using versioned job keys (`kds:<slug>:v<version>:<kind>`), while allowing explicit `reprint` actions.
