import { createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { env } from "@/config/env";
import { logger } from "@/infrastructure/logger/logger";
import type { MailAdapter, MailDeliveryRecord, MailMessage, MailProviderKind, MailTemplateKind } from "../types/mail.types.js";
import { renderMailTemplate } from "./mail-templates.service.js";

function hashRecipient(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 16);
}

class DisabledMailAdapter implements MailAdapter {
  readonly provider: MailProviderKind = "disabled";
  async send(message: MailMessage): Promise<void> {
    logger.info("mail.skipped_disabled", {
      template: message.template,
      idempotencyKey: message.idempotencyKey,
      recipientHash: hashRecipient(message.to),
    });
  }
}

export class SmtpMailAdapter implements MailAdapter {
  readonly provider: MailProviderKind;
  private readonly transport: ReturnType<typeof nodemailer.createTransport>;

  constructor(config: {
    provider: MailProviderKind;
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
  }) {
    this.provider = config.provider;
    this.transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 5000,
      disableFileAccess: true,
      disableUrlAccess: true,
    }, { from: config.from });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

export function createConfiguredMailAdapter(): MailAdapter {
  if (env.MAIL_PROVIDER === "disabled" || !env.MAIL_HOST || !env.MAIL_USER || !env.MAIL_PASS || !env.MAIL_FROM) {
    return new DisabledMailAdapter();
  }
  return new SmtpMailAdapter({
    provider: env.MAIL_PROVIDER,
    host: env.MAIL_HOST,
    port: env.MAIL_PORT ?? (env.MAIL_SECURE ? 465 : 587),
    secure: env.MAIL_SECURE ?? false,
    user: env.MAIL_USER,
    pass: env.MAIL_PASS,
    from: env.MAIL_FROM,
  });
}

export class MailService {
  private readonly deliveries = new Map<string, MailDeliveryRecord>();
  private readonly maxAttempts: number;
  private readonly adapterFactory: () => MailAdapter;

  constructor(adapterFactory: () => MailAdapter = createConfiguredMailAdapter, maxAttempts = 3) {
    this.adapterFactory = adapterFactory;
    this.maxAttempts = maxAttempts;
  }

  async sendTemplated(input: {
    to: string;
    template: MailTemplateKind;
    idempotencyKey: string;
    variables?: Record<string, string>;
  }): Promise<MailDeliveryRecord> {
    const existing = this.deliveries.get(input.idempotencyKey);
    if (existing && (existing.status === "sent" || existing.status === "skipped_disabled")) {
      return existing;
    }

    const rendered = renderMailTemplate(input.template, input.variables);
    const adapter = this.adapterFactory();
    const message: MailMessage = {
      to: input.to,
      template: input.template,
      idempotencyKey: input.idempotencyKey,
      ...rendered,
    };

    let attempts = 0;
    let lastError: string | undefined;
    while (attempts < this.maxAttempts) {
      attempts++;
      try {
        await adapter.send(message);
        const record: MailDeliveryRecord = {
          idempotencyKey: input.idempotencyKey,
          template: input.template,
          recipientHash: hashRecipient(input.to),
          provider: adapter.provider,
          status: adapter.provider === "disabled" ? "skipped_disabled" : "sent",
          attempts,
          updatedAt: new Date().toISOString(),
        };
        this.deliveries.set(input.idempotencyKey, record);
        return record;
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Delivery error";
        logger.error("mail.delivery_attempt_failed", {
          template: input.template,
          idempotencyKey: input.idempotencyKey,
          provider: adapter.provider,
          attempt: attempts,
        });
      }
    }

    const failed: MailDeliveryRecord = {
      idempotencyKey: input.idempotencyKey,
      template: input.template,
      recipientHash: hashRecipient(input.to),
      provider: adapter.provider,
      status: "failed",
      attempts,
      lastError,
      updatedAt: new Date().toISOString(),
    };
    this.deliveries.set(input.idempotencyKey, failed);
    return failed;
  }

  listDeliveries(): MailDeliveryRecord[] {
    return [...this.deliveries.values()].slice(-100);
  }
}

export const mailService = new MailService();
