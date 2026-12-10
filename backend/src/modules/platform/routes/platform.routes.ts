import { Router } from "express";
import { requireStaffPermission } from "@/middleware/auth.middleware";
import platformController from "@/modules/platform/controllers/platform.controller";
import {
  getAdministrators,
  getAnnouncements,
  getBusinessDetail,
  getBusinesses,
  getCoupons,
  getDevices,
  getFeatureFlags,
  getIntegrationsSummary,
  getInvoices,
  getOperationsHealth,
  getOutlets,
  getSecurityEvents,
  getSettings,
  getSubscriptionPayments,
  getTickets,
  getUsers,
  patchFeatureFlag,
  patchSetting,
  patchTicket,
  postAnnouncement,
  postAnnouncementPublish,
  postCoupon,
  postCouponDeactivate,
  postDeviceRevoke,
  postTicket,
  postTicketMessage,
  postUserStatus,
} from "../controllers/platform.admin.controller.js";

export const platformRoutes = Router();

platformRoutes.get("/overview", requireStaffPermission("platform.manage"), platformController.overview);
platformRoutes.patch("/businesses/:businessSlug/status", platformController.updateTenantStatus);

// Business, Outlet, User & Device management
platformRoutes.get("/businesses", getBusinesses);
platformRoutes.get("/businesses/:businessSlug", getBusinessDetail);
platformRoutes.get("/outlets", getOutlets);
platformRoutes.get("/users", getUsers);
platformRoutes.post("/users/:userSlug/suspend", postUserStatus(false));
platformRoutes.post("/users/:userSlug/reactivate", postUserStatus(true));
platformRoutes.get("/devices", getDevices);
platformRoutes.post("/devices/:deviceSlug/revoke", postDeviceRevoke);

// Finance & Coupons
platformRoutes.get("/invoices", getInvoices);
platformRoutes.get("/subscription-payments", getSubscriptionPayments);
platformRoutes.get("/coupons", getCoupons);
platformRoutes.post("/coupons", postCoupon);
platformRoutes.post("/coupons/:couponSlug/deactivate", postCouponDeactivate);

// Integrations & Operations
platformRoutes.get("/integrations/summary", getIntegrationsSummary);
platformRoutes.get("/operations/health", getOperationsHealth);

// Support & Announcements
platformRoutes.get("/support/tickets", getTickets);
platformRoutes.post("/support/tickets", postTicket);
platformRoutes.patch("/support/tickets/:ticketSlug", patchTicket);
platformRoutes.post("/support/tickets/:ticketSlug/messages", postTicketMessage);
platformRoutes.get("/announcements", getAnnouncements);
platformRoutes.post("/announcements", postAnnouncement);
platformRoutes.post("/announcements/:announcementSlug/publish", postAnnouncementPublish);

// Security, Settings & Feature Flags
platformRoutes.get("/administrators", getAdministrators);
platformRoutes.get("/security/events", getSecurityEvents);
platformRoutes.get("/settings", getSettings);
platformRoutes.patch("/settings/:category", patchSetting);
platformRoutes.get("/feature-flags", getFeatureFlags);
platformRoutes.patch("/feature-flags/:flagKey", patchFeatureFlag);

export default platformRoutes;
