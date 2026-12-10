import type { z } from "zod";
import type { invitationAcceptance, invitationInput, membershipInput } from "../schema/staff.schema.js";

export type StaffInvitationInput = z.infer<typeof invitationInput>;
export type StaffInvitationAcceptanceInput = z.infer<typeof invitationAcceptance>;
export type StaffMembershipInput = z.infer<typeof membershipInput>;
