import type { MailTemplateKind } from "../types/mail.types.js";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderMailTemplate(
  template: MailTemplateKind,
  vars: Record<string, string> = {},
): { subject: string; text: string; html: string } {
  const safe = (key: string, fallback = "") => vars[key] ?? fallback;
  const templates: Record<MailTemplateKind, { subject: string; body: string }> = {
    staff_invitation: {
      subject: `Cafe Pos — Staff invitation for ${safe("businessName", "your café")}`,
      body: `You have been invited to join ${safe("businessName", "Cafe Pos")}. Open the link to set up your account: ${safe("actionUrl", "(link provided by administrator)")}`,
    },
    password_reset: {
      subject: "Cafe Pos — Password reset request",
      body: `A password reset was requested for your Cafe Pos account. Continue here: ${safe("actionUrl", "(reset link)")}`,
    },
    account_recovery: {
      subject: "Cafe Pos — Account recovery notice",
      body: `Your Cafe Pos account recovery request has been processed (${safe("detail", "MFA/recovery")}).`,
    },
    subscription_reminder: {
      subject: `Cafe Pos — Subscription renewal reminder (${safe("planName", "Plan")})`,
      body: `Your ${safe("planName", "subscription")} renews on ${safe("renewalDate", "the upcoming billing date")}.`,
    },
    trial_expiration: {
      subject: `Cafe Pos — Trial ending soon (${safe("planName", "Trial")})`,
      body: `Your trial for ${safe("businessName", "your café")} ends on ${safe("expiresAt", "the scheduled date")}.`,
    },
    invoice_notification: {
      subject: `Cafe Pos — Invoice ${safe("invoiceNumber", "")}`.trim(),
      body: `Invoice ${safe("invoiceNumber", "statement")} for ${safe("amount", "")} is ready.`,
    },
    security_alert: {
      subject: "Cafe Pos — Security alert",
      body: `Security event detected: ${safe("event", "account activity")}. If this was not you, contact your administrator immediately.`,
    },
  };

  const selected = templates[template];
  return {
    subject: selected.subject,
    text: selected.body,
    html: `<div style="font-family:sans-serif;line-height:1.5;color:#1a2628"><p>${escapeHtml(selected.body)}</p></div>`,
  };
}
