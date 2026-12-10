import { randomBytes } from "node:crypto";

export const newSlug = (kind: string) => kind + "-" + randomBytes(16).toString("hex");
