import { Problem } from "@/error/index";
import { fiscalDisplayStatus } from "@/modules/billing/fiscal/services/fiscal-reconciliation.service";
import { respond } from "@/shared/http/api-response";
import { beginSubmission } from "@/modules/billing/fiscal/services/fiscal-submission.service";
import { listFiscalDocuments } from "@/modules/billing/fiscal/repositories/fiscal.repository";
import type { Request, Response } from "express";
import { idempotencySchema, parseInput } from "@/shared/validation/input";
import { requireOutlet, requirePermission, staffMutation } from "@/modules/access-control/services/auth-policy";
import { z } from "zod";
import { fiscalInput, stageFiscalDocument } from "@/modules/billing/fiscal/services/fiscal.service";
import { readFiscalPreview } from "@/modules/billing/fiscal/services/fiscal-preview.service";
import { renderFiscalPdf } from "@/modules/billing/fiscal/services/fiscal-pdf.service";
import { outletParam, outletRead, outletWrite } from "@/modules/outlets/services/outlet-policy";

class FiscalController {
  async preview(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "fiscal.view");
    requirePermission(actor, "invoice.view");
    respond.success(res, { data: await readFiscalPreview(outletSlug, outletParam(req, "fiscalSlug")) });
  }

  async pdf(req: Request, res: Response) {
    const { actor, outletSlug } = await outletRead(req, "fiscal.view");
    requirePermission(actor, "invoice.view");
    const format = parseInput(z.enum(["thermal", "a4"]).default("a4"), req.query.format, "Choose thermal or A4 output.");
    const slug = outletParam(req, "fiscalSlug");
    const document = await readFiscalPreview(outletSlug, slug);
    if (document.integrity !== "matched") {
      throw new Problem(409, "FISCAL_TOTAL_MISMATCH", "This fiscal document does not match its source records. Export is unavailable until reconciled.");
    }
    const content = await renderFiscalPdf(document, format);
    res.setHeader("Cache-Control", "no-store");
    res.attachment(`${slug}-${format}.pdf`).send(content);
  }

  async list(req: Request, res: Response) {
    const { outletSlug } = await outletRead(req, "fiscal.view");
    const docs = await listFiscalDocuments(outletSlug);
    respond.success(res, {
      data: docs.map((doc) => ({
        slug: doc.slug,
        kind: doc.kind,
        number: doc.document_number,
        date: doc.document_date,
        status: fiscalDisplayStatus(doc.status, doc.cbms_code),
        cbmsCode: doc.cbms_code,
        taxablePaisa: Number(doc.taxable_paisa),
        vatPaisa: Number(doc.vat_paisa),
        exemptPaisa: Number(doc.exempt_paisa),
        submittedAt: doc.submitted_at,
        receipt: doc.invoices.number,
      })),
      meta: { liveEnabled: false, preparationEnabled: false },
    });
  }

  async stage(req: Request, res: Response) {
    const input = parseInput(fiscalInput, req.body);
    const data = await outletWrite<{ slug: string; status: string }>(req, "fiscal.prepare", "fiscal.stage", input, (db, _actor, outletSlug) =>
      stageFiscalDocument(db, outletSlug, input),
    );
    respond.created(res, { data });
  }

  async submit(req: Request) {
    const slug = outletParam(req, "fiscalSlug");
    const outletSlug = outletParam(req);
    parseInput(idempotencySchema, req.get("Idempotency-Key"), "A valid Idempotency-Key is required");

    await staffMutation(req, "fiscal.submit", async (db, actor) => {
      requireOutlet(actor, outletSlug);
      return beginSubmission(db, outletSlug, slug);
    });
  }
}

const fiscalController = new FiscalController();
export default fiscalController;
