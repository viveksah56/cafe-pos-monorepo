import { z } from "zod";
import { note, paisa, version } from "@/shared/validation/pos.schemas";

export const openInput = z.strictObject({ openingFloatPaisa: paisa });

export const closeInput = z.strictObject({ expectedVersion: version, countedPaisa: paisa, reason: note.optional() });
