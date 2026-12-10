import type { Request, Response } from "express";
import { respond } from "@/shared/http/api-response";
import { env } from "@/config/env";
import { mailService } from "../services/mail.service.js";
import type { MailTemplateKind } from "../types/mail.types.js";

class MailController {
  status(_req: Request, res: Response) {
    respond.success(res, {
      data: {
        provider: env.MAIL_PROVIDER,
        configured: env.MAIL_PROVIDER !== "disabled",
        recentDeliveries: mailService.listDeliveries(),
      },
    });
  }

  async sendTest(_req: Request, res: Response) {
    const body = res.locals.validatedBody as {
      to: string;
      template: MailTemplateKind;
      idempotencyKey: string;
      variables?: Record<string, string>;
    };
    const record = await mailService.sendTemplated(body);
    respond.success(res, { data: record });
  }
}

export const mailController = new MailController();
export default mailController;
