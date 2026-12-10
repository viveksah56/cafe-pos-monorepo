export interface SyncOperationInput {
  operationId: string;
  operationType: string;
  baseVersion?: number;
  expectedTotalPaisa?: number;
  actualTotalPaisa?: number;
  payload?: Record<string, unknown>;
}

export interface SubmitSyncOperationsInput {
  deviceSlug: string;
  allowOfflineCashSale?: boolean;
  operations: SyncOperationInput[];
}

export interface ResolveSyncConflictInput {
  status: "resolved" | "discarded";
  resolutionNote: string;
}
