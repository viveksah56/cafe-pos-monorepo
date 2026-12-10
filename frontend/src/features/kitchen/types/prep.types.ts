import type { Line } from "@/features/orders/types/line.types";

export type Station = { slug: string; name: string; kind: "bar" | "kitchen" };

export type Ticket = {
  slug: string; orderNumber: string; status: "queued" | "preparing" | "ready" | "handed_over";
  version: number; createdAt: string; items: (Line & { notes: string | null })[];
};
