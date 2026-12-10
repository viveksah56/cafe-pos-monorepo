# Staff authentication

Sign-in returns a redacted identity, CSRF token and an opaque HttpOnly session cookie. PostgreSQL stores the session token digest and expiry. Authentication resolves the business, role and accessible outlets on each authorized request.

Staff mutations check the request origin and CSRF token. Invite, reset and device tokens have their own scopes. Roles and memberships determine access independently of frontend routes. Initial tenant signup provisions the role presets, owner and first outlet with a register and preparation stations.
