import {
Armchair,Banknote,CalendarClock,ChartColumn,CookingPot,CreditCard,
Package,Printer,ReceiptText,ShoppingBag,ShoppingCart,Truck,Utensils,
} from "lucide-react";
import type { Session } from "@/features/auth/types/session.types";

import { counterSalePermissions } from "@/lib/permissions";

export const outletNavigation = {
  pos: { label: "Cash counter", Icon: Banknote, group: "Service", permissions: counterSalePermissions },
  floor: { label: "Dining floor", Icon: Armchair, group: "Service", permissions: ["floor.view"] },
  prep: { label: "Preparation board", Icon: CookingPot, group: "Service", permissions: ["station.view", "ticket.view"] },
  expo: { label: "Handoff", Icon: ShoppingBag, group: "Service", permissions: ["ticket.view", "order.fulfill"] },
  fulfillment: { label: "Scheduled orders", Icon: CalendarClock, group: "Service", permissions: ["order.view"] },
  delivery: { label: "Delivery & couriers", Icon: Truck, group: "Service", permissions: ["order.create"] },
  menu: { label: "Outlet menu", Icon: Utensils, group: "Stock and setup", permissions: ["catalog.read", "catalog.availability.manage"] },
  inventory: { label: "Inventory", Icon: Package, group: "Stock and setup", permissions: ["stock.view"] },
  purchasing: { label: "Purchasing", Icon: ShoppingCart, group: "Stock and setup", permissions: ["purchase.view"] },
  transfers: { label: "Stock transfers", Icon: Truck, group: "Stock and setup", permissions: ["stock.view"] },
  equipment: { label: "Equipment", Icon: Printer, group: "Stock and setup", permissions: ["register.manage", "station.view"] },
  billing: { label: "Billing", Icon: CreditCard, group: "Finance", permissions: ["bill.view"] },
  daybook: { label: "Daybook and drawer", Icon: Banknote, group: "Finance", permissions: ["drawer.view"] },
  history: { label: "Receipts and drawers", Icon: ReceiptText, group: "Finance", permissions: ["invoice.view", "drawer.view"], any: true },
  reports: { label: "Sales reports", Icon: ChartColumn, group: "Finance", permissions: ["reports.sales.read"] },
  "payment-reviews": { label: "Payment review", Icon: CreditCard, group: "Finance", permissions: ["payment.review"] },
  settlements: { label: "Settlements", Icon: Banknote, group: "Finance", permissions: ["finance.settle"] },
  fiscal: { label: "Fiscal documents", Icon: ReceiptText, group: "Finance", permissions: ["fiscal.view"] },
} as const;

export type OutletWorkspaceMode = keyof typeof outletNavigation;
export const outletWorkspaceModes = Object.keys(outletNavigation) as OutletWorkspaceMode[];

export function canOpenOutletWorkspace(session: Session, mode: OutletWorkspaceMode) {
  const entry = outletNavigation[mode];
  const allowed = (permission: string) => session.permissions.includes(permission);
  return "any" in entry ? entry.permissions.some(allowed) : entry.permissions.every(allowed);
}
