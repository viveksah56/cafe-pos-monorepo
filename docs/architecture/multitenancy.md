# Business and outlet isolation

A business owns its outlets. Owners can access active outlets in their business. For other staff, permissions and outlet memberships constrain their access. Kitchen workflows can also restrict a user to assigned stations. Platform administration uses explicit permissions, and guest or enrolled-device credentials use their own scoped flows.

The API derives the business from the authenticated session. An outlet URL supplies the requested scope, and the policy verifies membership before loading records. Resource queries include outlet or business ownership. The browser and Flutter should treat client-side permission checks as navigation controls and let the API enforce access.

Authorization and tenant tests cover cross-business and cross-outlet operations. PostgreSQL row-level security is a possible additional control after pool and transaction behavior is verified. See [tenant isolation tests](../security/tenant-isolation.md).
