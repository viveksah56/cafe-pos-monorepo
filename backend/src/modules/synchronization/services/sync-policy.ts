import { Problem } from "@/error/index";

export const OFFLINE_ALLOWED_OPERATIONS = new Set([
  "browse_menu",
  "create_draft_order",
  "modify_draft_order",
]);

export const OFFLINE_CONDITIONAL_OPERATIONS = new Set(["cash_sale"]);

export const ONLINE_ONLY_OPERATIONS = new Set([
  "digital_payment",
  "payment_verify",
  "fiscal_submit",
  "loyalty_redeem",
  "merchant_config",
  "subscription_change",
]);

export function assertOfflineOperationAllowed(
  operationType: string,
  options: { allowOfflineCashSale?: boolean } = {},
) {
  if (OFFLINE_ALLOWED_OPERATIONS.has(operationType)) return;
  if (OFFLINE_CONDITIONAL_OPERATIONS.has(operationType) && options.allowOfflineCashSale) return;
  throw new Problem(
    403,
    "OFFLINE_OPERATION_NOT_ALLOWED",
    `Operation '${operationType}' is not permitted for offline synchronization.`,
  );
}
