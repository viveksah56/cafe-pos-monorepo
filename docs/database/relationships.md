# Core database relationships

Businesses own outlets and staff accounts. Membership tables associate users with outlets and stations. Orders belong to outlets, and order lines reference products and stations. Tickets collect the order's preparation work by station.

Bills reference orders. Bill items allocate quantities from order lines. Tenders and refunds record amounts and state, settlements group reconciled entries, and fiscal documents link to source invoices and refunds. Where the SQL schema supports it, resource registry and composite constraints enforce slug type and outlet consistency.

See [database schema](schema.md) and the [models tree](../structure/backend.md).
