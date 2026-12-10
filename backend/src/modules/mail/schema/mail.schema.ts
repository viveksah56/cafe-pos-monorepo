import { z } from "zod";

export const mailTemplateSchema = z.enum([
  "staff_invitation",
  "password_reset",
  "account_recovery",
  "subscription_reminder",
  "trial_expiration",
  "invoice_notification",
  "security_alert",
]);

export const mailDispatchSchema = z.strictObject({
  to: z.email(),
  template: mailTemplateSchema,
  idempotencyKey: z.string().trim().min(6).max(120),
  variables: z.record(z.string(), z.string().max(500)).default({}),
});
