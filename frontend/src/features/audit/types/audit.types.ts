
export type AuditLog = {
  slug: string;
  businessSlug: string;
  outletSlug: string | null;
  actorType: "staff" | "device" | "guest" | "system";
  actorUserSlug: string | null;
  actorEmail: string | null;
  actorRoleSlug: string | null;
  deviceSlug: string | null;
  action: string;
  requiredPermission: string | null;
  outcome: "success" | "denied" | "failed";
  targetKind: string | null;
  targetSlug: string | null;
  requestRef: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: string | null;
  deviceOs: string | null;
  deviceBrowser: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AuditSummary = {
  outcomes: Record<string, number>;
  deviceTypes: Record<string, number>;
};

export type AuditFilters = {
  outcome?: "success" | "denied" | "failed";
  actorType?: "staff" | "device" | "guest" | "system";
  q?: string;
};

export type AuditRetentionPolicy = {
  slug: string | null;
  businessSlug: string;
  version: number;
  activeRetentionDays: number;
  archiveAfterDays: number;
  disposalEnabled: boolean;
  createdAt: string | null;
};

export type AuditExportResult = {
  slug: string;
  format: "json" | "csv";
  recordCount: number;
  checksumSha256: string;
  expiresAt: string;
  content: string;
};
