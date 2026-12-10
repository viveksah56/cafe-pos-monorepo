export type MailProviderKind = "disabled" | "smtp" | "mailtrap" | "google";

export type MailTemplateKind =
  | "staff_invitation"
  | "password_reset"
  | "account_recovery"
  | "subscription_reminder"
  | "trial_expiration"
  | "invoice_notification"
  | "security_alert";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  idempotencyKey: string;
  template: MailTemplateKind;
}

export interface MailDeliveryRecord {
  idempotencyKey: string;
  template: MailTemplateKind;
  recipientHash: string;
  provider: MailProviderKind;
  status: "sent" | "skipped_disabled" | "failed";
  attempts: number;
  lastError?: string;
  updatedAt: string;
}

export interface MailAdapter {
  readonly provider: MailProviderKind;
  send(message: MailMessage): Promise<void>;
}
