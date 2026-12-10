import type { Session } from "@/features/auth/types/session.types";

export const ROLES = {
  PLATFORM_ADMIN: "PLATFORM_ADMIN",
  RESTAURANT_OWNER: "RESTAURANT_OWNER",
  MANAGER: "MANAGER",
  CASHIER: "CASHIER",
  KITCHEN_STAFF: "KITCHEN_STAFF",
  WAITER: "WAITER",
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  PLATFORM_MANAGE: "platform.manage",
  AUDIT_READ: "audit.read",
  OUTLET_READ: "outlet.read",
  OUTLET_CREATE: "outlet.create",
  OUTLET_SETTINGS_VIEW: "outlet.settings.view",
  OUTLET_SETTINGS_MANAGE: "outlet.settings.manage",
  REPORTS_SALES_READ: "reports.sales.read",
  REPORTS_EXPORT: "reports.export",
  STAFF_VIEW: "staff.view",
  STAFF_INVITE: "staff.invite",
  STAFF_MANAGE: "staff.manage",
  ROLES_VIEW: "roles.view",
  ROLES_MANAGE: "roles.manage",
  DRAWER_VIEW: "drawer.view",
  DRAWER_OPEN: "drawer.open",
  DRAWER_CLOSE: "drawer.close",
  BILL_VIEW: "bill.view",
  BILL_CREATE: "bill.create",
  PAYMENT_CREATE: "payment.create",
  PAYMENT_CAPTURE_CASH: "payment.capture_cash",
  INVOICE_VIEW: "invoice.view",
  INVOICE_ISSUE: "invoice.issue",
  FINANCE_SETTLE: "finance.settle",
  FISCAL_VIEW: "fiscal.view",
  FLOOR_VIEW: "floor.view",
  FLOOR_SEAT: "floor.seat",
  STATION_VIEW: "station.view",
  TICKET_VIEW: "ticket.view",
  TICKET_ADVANCE: "ticket.advance",
  ORDER_FULFILL: "order.fulfill",
  ORDER_VIEW: "order.view",
  STOCK_VIEW: "stock.view",
  PURCHASE_VIEW: "purchase.view",
  CATALOG_READ: "catalog.read",
  APPROVAL_DECIDE: "approval.decide",
} as const;

export const counterSalePermissions = ["catalog.read", "drawer.view", "order.create", "order.send", "payment.capture_cash", "invoice.issue"];

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function resolveAppRole(session: Session): AppRole {
  if (session.permissions.includes(PERMISSIONS.PLATFORM_MANAGE) || session.roleSlug === "role-platform-admin") {
    return ROLES.PLATFORM_ADMIN;
  }
  if (
    session.roleSlug === "role-owner"
    || session.roleSlug === "role-outlet-admin"
    || session.roleSlug === "role-finance"
  ) {
    return ROLES.RESTAURANT_OWNER;
  }
  if (session.roleSlug === "role-shift-manager") return ROLES.MANAGER;
  if (session.roleSlug === "role-cashier") return ROLES.CASHIER;
  if (session.roleSlug === "role-kitchen" || session.roleSlug === "role-expeditor") return ROLES.KITCHEN_STAFF;
  if (session.roleSlug === "role-server") return ROLES.WAITER;
  return ROLES.RESTAURANT_OWNER;
}

export function hasPermission(session: Session | null | undefined, permission: string): boolean {
  return Boolean(session?.permissions.includes(permission));
}

export function hasAnyPermission(session: Session | null | undefined, required: readonly string[]): boolean {
  if (!session) return false;
  return required.some((perm) => session.permissions.includes(perm));
}
