export const rolePresets = {
  "role-platform-admin": "Platform Admin",
  "role-owner": "Owner",
  "role-outlet-admin": "Outlet Admin",
  "role-shift-manager": "Shift Manager",
  "role-cashier": "Cashier",
  "role-server": "Server",
  "role-kitchen": "Kitchen or Barista",
  "role-expeditor": "Expeditor",
  "role-stock-clerk": "Stock Clerk",
  "role-finance": "Finance",
  "role-customer": "Guest or Customer",
  "role-device": "Device or Integration",
} as const;

export function canSignInAsStaff(roleSlug: string) {
  return Object.hasOwn(rolePresets, roleSlug) && roleSlug !== "role-customer" && roleSlug !== "role-device";
}

export const permissions = [
  "approval.decide",
  "approval.request",
  "audit.read",
  "bill.create",
  "bill.quote",
  "bill.view",
  "catalog.availability.manage",
  "catalog.manage",
  "catalog.publish",
  "catalog.read",
  "customer.manage",
  "daybook.close",
  "device.enroll",
  "drawer.close",
  "drawer.move_cash",
  "drawer.open",
  "drawer.view",
  "events.read",
  "finance.post",
  "finance.settle",
  "finance.writeoff.approve",
  "fiscal.view",
  "fiscal.prepare",
  "fiscal.submit",
  "floor.close",
  "floor.manage",
  "floor.move",
  "floor.qr.manage",
  "floor.seat",
  "floor.view",
  "invoice.issue",
  "invoice.view",
  "loyalty.view",
  "order.accept",
  "order.create",
  "order.edit",
  "order.fulfill",
  "order.move",
  "order.send",
  "order.view",
  "order.void",
  "outlet.create",
  "outlet.read",
  "outlet.settings.manage",
  "outlet.settings.view",
  "payment.capture_cash",
  "payment.create",
  "payment.reconcile",
  "payment.review",
  "payment.view",
  "platform.manage",
  "printer.manage",
  "printer.reprint",
  "printer.templates.manage",
  "printer.view",
  "purchase.approve",
  "purchase.bill.create",
  "purchase.create",
  "purchase.receive",
  "purchase.supplier.manage",
  "purchase.view",
  "refund.create",
  "register.manage",
  "register.view",
  "reports.export",
  "reports.sales.read",
  "reservations.manage",
  "reservations.read",
  "roles.manage",
  "roles.view",
  "services.manage",
  "staff.invite",
  "staff.manage",
  "staff.view",
  "station.manage",
  "station.view",
  "stock.count",
  "stock.manage",
  "stock.production.post",
  "stock.recipe.manage",
  "stock.transfer.create",
  "stock.transfer.dispatch",
  "stock.transfer.receive",
  "stock.view",
  "stock.waste",
  "ticket.advance",
  "ticket.view",
] as const;

export type Permission = typeof permissions[number];
export type PresetRole = keyof typeof rolePresets;

const tenantOwnerPermissions = permissions.filter((p) => p !== "platform.manage");

const presetPermissions = {
  "role-platform-admin": ["platform.manage", "audit.read"],
  "role-owner": tenantOwnerPermissions,
  "role-outlet-admin": [
    "outlet.read", "outlet.settings.view", "outlet.settings.manage", "staff.view", "staff.invite", "staff.manage",
    "roles.view", "catalog.read", "catalog.manage", "catalog.publish", "catalog.availability.manage", "device.enroll",
    "floor.view", "floor.manage", "floor.qr.manage", "station.view", "station.manage", "register.view",
    "register.manage", "printer.view", "printer.manage", "printer.templates.manage", "services.manage",
    "reservations.read", "reservations.manage", "reports.sales.read",
  ],
  "role-shift-manager": [
    "outlet.read", "catalog.read", "catalog.availability.manage", "order.view", "order.accept", "order.fulfill",
    "order.move", "order.void", "floor.view", "floor.move", "reservations.read", "reservations.manage", "invoice.view", "refund.create", "drawer.view", "drawer.close", "bill.view", "bill.create", "payment.view", "payment.review",
    "ticket.view", "station.view", "approval.request", "approval.decide", "purchase.view", "purchase.approve", "daybook.close", "reports.sales.read",
  ],
  "role-cashier": [
    "outlet.read", "catalog.read", "order.view", "order.create", "order.edit", "order.send", "order.accept",
    "bill.quote", "bill.create", "bill.view", "payment.view", "payment.create", "payment.capture_cash", "payment.review",
    "invoice.view", "invoice.issue", "floor.view", "drawer.view", "drawer.open", "drawer.move_cash", "drawer.close",
    "register.view", "approval.request", "printer.reprint",
  ],
  "role-server": [
    "outlet.read", "catalog.read", "floor.view", "floor.seat", "floor.move", "floor.close", "floor.qr.manage",
    "reservations.read", "order.view", "order.create", "order.accept", "order.edit", "order.send", "ticket.view", "bill.quote", "bill.view",
  ],
  "role-kitchen": ["outlet.read", "station.view", "ticket.view", "ticket.advance", "events.read"],
  "role-expeditor": ["outlet.read", "station.view", "order.view", "ticket.view", "ticket.advance", "order.fulfill", "events.read"],
  "role-stock-clerk": [
    "outlet.read", "stock.view", "stock.count", "stock.waste", "stock.transfer.create", "stock.transfer.dispatch",
    "stock.transfer.receive", "stock.production.post", "purchase.view", "purchase.create", "purchase.receive",
  ],
  "role-finance": [
    "outlet.read", "bill.view", "invoice.view", "drawer.view", "payment.view", "payment.reconcile", "payment.review", "finance.post", "finance.settle",
    "finance.writeoff.approve", "fiscal.view", "fiscal.prepare", "refund.create", "reports.sales.read", "reports.export", "audit.read",
    "purchase.view", "purchase.bill.create",
  ],
  "role-customer": [],
  "role-device": [],
} satisfies Record<PresetRole, readonly Permission[]>;

const knownPermissions = new Set<string>(permissions);
export const presetOnlyPermissions = new Set<Permission>([
  "platform.manage", "roles.manage", "outlet.create", "staff.invite", "staff.manage", "device.enroll",
]);

type RoleRecord = {
  slug: string;
  business_slug: string | null;
  permissions: string[];
  resource_slugs: { archived_at: Date | null };
};

export function isPresetRole(slug: string): slug is PresetRole {
  return Object.hasOwn(rolePresets, slug);
}

export function rolePermissions(role: RoleRecord, businessSlug: string): readonly Permission[] | null {
  if (role.resource_slugs.archived_at) return null;
  if (isPresetRole(role.slug)) {
    return role.business_slug === null && canSignInAsStaff(role.slug) ? presetPermissions[role.slug] : null;
  }
  if (role.business_slug !== businessSlug) return null;
  return role.permissions.filter(
    (permission): permission is Permission => knownPermissions.has(permission) && !presetOnlyPermissions.has(permission as Permission),
  );
}

export function assignableRole(role: RoleRecord, businessSlug: string, actorRoleSlug: string) {
  if (!rolePermissions(role, businessSlug) || ["role-owner", "role-platform-admin"].includes(role.slug)) return false;
  return actorRoleSlug === "role-owner" || (
    actorRoleSlug === "role-outlet-admin" && isPresetRole(role.slug)
    && role.slug !== "role-outlet-admin" && role.slug !== "role-finance"
  );
}
