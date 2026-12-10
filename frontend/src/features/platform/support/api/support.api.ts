import type { ApiSuccessResponse } from "@/shared/api";
import { api } from "@/lib/api";

export type TicketRow = {
  slug: string;
  businessName: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  messages: { slug: string; body: string }[];
};

export type AnnouncementRow = {
  slug: string;
  title: string;
  body: string;
  severity: string;
  status: string;
  createdAt: string;
};

export const platformSupportService = {
  async listTickets(signal?: AbortSignal): Promise<TicketRow[]> {
    const res = await api.get<ApiSuccessResponse<TicketRow[]>>("/platform/support/tickets", { signal });
    return res.data.data;
  },

  async listAnnouncements(signal?: AbortSignal): Promise<AnnouncementRow[]> {
    const res = await api.get<ApiSuccessResponse<AnnouncementRow[]>>("/platform/announcements", { signal });
    return res.data.data;
  },

  async createTicket(body: { businessSlug: string; subject: string; message: string }): Promise<void> {
    await api.post("/platform/support/tickets", body, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },

  async updateTicketStatus(slug: string, status: string): Promise<void> {
    await api.patch(`/platform/support/tickets/${slug}`, { status }, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },

  async createAnnouncement(body: { title: string; body: string }): Promise<void> {
    await api.post("/platform/announcements", body, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },

  async publishAnnouncement(slug: string): Promise<void> {
    await api.post(`/platform/announcements/${slug}/publish`, {}, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  },
};
