export type DeliveryStatus =
  | "REQUESTED"
  | "ASSIGNED"
  | "ACCEPTED"
  | "PICKED_UP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED"
  | "RETURNED";

export interface CreateCourierInput {
  name: string;
  phone: string;
  vehicleType: string;
}

export interface CreateDeliveryInput {
  orderSlug: string;
  deliveryAddress: string;
  instructions?: string;
  deliveryFeePaisa?: number;
  codCollectiblePaisa?: number;
}

export interface AssignCourierInput {
  courierSlug: string;
}

export interface DeliveryStatusInput {
  status: Exclude<DeliveryStatus, "REQUESTED" | "ASSIGNED">;
  proofNote?: string;
  codCollectedPaisa?: number;
  codRemitted?: boolean;
}
