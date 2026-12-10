# Plan limits

| Key | Business-wide usage |
| --- | --- |
| `max_outlets` | Nonarchived outlets. |
| `max_staff` | Unique active, nonremoved, nonarchived staff users, including the owner. Customer, platform and device accounts are excluded. Multiple outlet assignments share a seat. |
| `max_registers` | Nonarchived registers at active outlets, including default provisioning. |
| `max_devices` | Nonrevoked, nonarchived devices at active outlets with credentials or an unexpired enrollment. Rotation reuses the seat. |

An enabled numeric entry is bounded. Enabled with null is unlimited. Disabled is zero. Missing or conflicting configuration blocks the affected operation with `ENTITLEMENT_CONFIGURATION_INVALID`.

Issuing an invitation checks current availability. Pending invitations do not reserve seats. Acceptance checks and consumes a seat in the same transaction. Suspension releases the seat and reactivation checks capacity again.

Quota checks and writes share the existing serializable transactions. The bounded retry helper handles both Prisma write conflicts and serialization failures surfaced directly by the PostgreSQL adapter. Plan transitions and transactional quota reads are ordered by PostgreSQL. Counters and locks in application memory are unnecessary.

Current APIs have no separate outlet reactivation, direct staff account creation or register reactivation route. Future usage-increasing operations must apply the same transactional check. [Feature mapping](feature-access.md)
