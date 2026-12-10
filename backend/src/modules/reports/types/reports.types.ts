import type { z } from "zod";
import type { salesReportQuerySchema } from "../sales/schema/sales-report.schemas.js";

export type SalesReportQuery = z.infer<typeof salesReportQuerySchema>;
