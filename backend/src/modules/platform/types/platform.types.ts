import type { z } from "zod";
import type {
  adminReasonSchema,
  announcementCreateSchema,
  couponCreateSchema,
  featureFlagUpdateSchema,
  platformSettingUpdateSchema,
  supportMessageCreateSchema,
  supportTicketCreateSchema,
  supportTicketUpdateSchema,
} from "../schema/platform.admin.schemas.js";

export type CouponCreateInput = z.infer<typeof couponCreateSchema>;
export type SupportTicketCreateInput = z.infer<typeof supportTicketCreateSchema>;
export type SupportTicketUpdateInput = z.infer<typeof supportTicketUpdateSchema>;
export type SupportMessageCreateInput = z.infer<typeof supportMessageCreateSchema>;
export type AnnouncementCreateInput = z.infer<typeof announcementCreateSchema>;
export type PlatformSettingUpdateInput = z.infer<typeof platformSettingUpdateSchema>;
export type FeatureFlagUpdateInput = z.infer<typeof featureFlagUpdateSchema>;
export type AdminReasonInput = z.infer<typeof adminReasonSchema>;
