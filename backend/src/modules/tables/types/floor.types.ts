import type { z } from "zod";
import type {
  closeTableSchema,
  moveTableSchema,
  reservationInputSchema,
  seatInputSchema,
  tableInputSchema,
  tableOrderInputSchema,
  voidOrderInputSchema,
} from "../schema/floor.schema.js";

export type CreateTableInput = z.infer<typeof tableInputSchema>;
export type SeatTableInput = z.infer<typeof seatInputSchema>;
export type CloseTableInput = z.infer<typeof closeTableSchema>;
export type MoveTableInput = z.infer<typeof moveTableSchema>;
export type ReservationInput = z.infer<typeof reservationInputSchema>;
export type TableOrderInput = z.infer<typeof tableOrderInputSchema>;
export type VoidOrderInput = z.infer<typeof voidOrderInputSchema>;
