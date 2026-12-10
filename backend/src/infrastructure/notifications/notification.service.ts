export type AuthNotificationKind =
  | "password_reset_requested"
  | "password_reset_completed"
  | "mfa_enabled"
  | "mfa_disabled"
  | "recovery_code_used"
  | "account_recovery_requested";

export type NotificationDeliveryResult = {
  delivered: boolean;
  reason?: string;
};

export interface AuthNotificationSender {
  send(input: {
    toEmail: string;
    kind: AuthNotificationKind;
    resetUrl?: string;
  }): Promise<NotificationDeliveryResult>;
}

export const unconfiguredNotificationSender: AuthNotificationSender = {
  async send() {
    return {
      delivered: false,
      reason: "NOTIFICATION_PROVIDER_UNCONFIGURED",
    };
  },
};

function subjectFor(kind: AuthNotificationKind): string {
  switch (kind) {
    case "password_reset_requested":
      return "Cafe POS password reset instructions";
    case "password_reset_completed":
      return "Your Cafe POS password was changed";
    case "mfa_enabled":
      return "Two-factor authentication enabled on Cafe POS";
    case "mfa_disabled":
      return "Two-factor authentication disabled on Cafe POS";
    case "recovery_code_used":
      return "A Cafe POS MFA recovery code was used";
    case "account_recovery_requested":
      return "Cafe POS owner account recovery requested";
  }
}

export function getNotificationSender(): AuthNotificationSender {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.NOTIFICATION_FROM_EMAIL?.trim();
  if (resendKey && fromEmail) {
    return {
      async send({ toEmail, kind, resetUrl }) {
        try {
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [toEmail],
              subject: subjectFor(kind),
              text: resetUrl ? `${subjectFor(kind)}\n\nReset link: ${resetUrl}` : subjectFor(kind),
            }),
            signal: AbortSignal.timeout(5000),
          });
          return response.ok
            ? { delivered: true }
            : { delivered: false, reason: `RESEND_HTTP_${response.status}` };
        } catch {
          return { delivered: false, reason: "RESEND_REQUEST_FAILED" };
        }
      },
    };
  }

  const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    return {
      async send(input) {
        try {
          const response = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
            signal: AbortSignal.timeout(5000),
          });
          return response.ok
            ? { delivered: true }
            : { delivered: false, reason: `WEBHOOK_HTTP_${response.status}` };
        } catch {
          return { delivered: false, reason: "WEBHOOK_REQUEST_FAILED" };
        }
      },
    };
  }

  return unconfiguredNotificationSender;
}
