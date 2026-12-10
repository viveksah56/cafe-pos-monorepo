# Test fixtures

The PostgreSQL runner creates a randomly named local database for each suite, applies all committed Prisma migrations and drops that database after the suite. The browser and contract fixtures require that disposable database name and an empty business table. Local project data is preserved.

Fixtures include these isolated workspaces.

| Business | Outlets | Accounts |
| --- | --- | --- |
| Browser Cafe | Patan and Thamel | Owner, cashier, server, shift manager, barista, expeditor, stock clerk and finance |
| Remote Cafe | Lalitpur | Independent owner |
| Trial Cafe | Kirtipur | Owner on the expired managed trial |
| Platform Operator | None | Platform administrator |

Accounts use synthetic `example.test` identifiers and a fresh generated password. The fixtures seed menu prices in NPR paisa, ingredients, tables, station assignments, cash registers and sandbox merchant profiles. The contract scenarios create the orders, bills and payments they verify. The expired-trial plan has quotas of one outlet, staff member, register and device.

The fetch stub allows requests to the loopback test server. It supplies provider responses only for the sandbox destinations used by the eSewa and Khalti adapters and rejects other destinations. Checkout reservation, verification, recovery state and idempotency use the real application code and database. Browser auth files are created with restrictive permissions in a per-run temporary directory and deleted when the runner exits.
