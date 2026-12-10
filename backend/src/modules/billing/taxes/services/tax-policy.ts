import { Problem } from "@/error/app.error";

export function requireApprovedSaleTaxPolicy(taxEnabled: boolean | undefined) {
  if (taxEnabled) {
    throw new Problem(409, "TAX_POLICY_NOT_APPROVED", "Tax-enabled sales and new payments are paused pending approval of the outlet tax policy.");
  }
}

export function fiscalSnapshotRequired() {
  return new Problem(409, "FISCAL_SNAPSHOT_REQUIRED", "Fiscal preparation and submission require an approved financial snapshot. Existing documents can still be viewed.");
}
