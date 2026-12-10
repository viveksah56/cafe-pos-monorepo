import { z } from "zod";
import { slugSchema } from "@/shared/validation/input";

export const createCourierSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(30),
  vehicleType: z.string().trim().min(2).max(50),
});

export const createDeliverySchema = z.object({
  orderSlug: slugSchema,
  deliveryAddress: z.string().trim().min(4).max(300),
  instructions: z.string().trim().max(300).optional(),
  deliveryFeePaisa: z.number().int().min(0).optional(),
  codCollectiblePaisa: z.number().int().min(0).optional(),
});

export const assignCourierSchema = z.object({
  courierSlug: slugSchema,
});

export const deliveryStatusSchema = z.object({
  status: z.enum(["ACCEPTED", "PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "FAILED", "RETURNED"]),
  proofNote: z.string().trim().max(300).optional(),
  codCollectedPaisa: z.number().int().min(0).optional(),
  codRemitted: z.boolean().optional(),
});
