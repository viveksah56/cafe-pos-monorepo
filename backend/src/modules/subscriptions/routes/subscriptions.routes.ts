import { Router } from "express";
import {
  cancel, changePlan, changePlatformPlan, checkout, createPlatformPlan, duplicatePlatformPlan, getOwnerSubscription,
  getPlatformFeatures, history, plan, plans, platformRevenue, platformSubscription, platformSubscriptions,
  previewPlatformPlan, providerCheckoutUnavailable, publishPlatformVersion, renew, setPlatformPlanLifecycle,
  setSubscriptionSuspension, trial,
} from "../controllers/subscriptions.controller.js";
import {
  getBusinessCustomPlanOffers,
  postAcceptBusinessCustomPlanOffer,
  postAssignCustomPlan,
  postBusinessCustomPlanRequest,
  postPlatformCustomPlan,
  postRejectCustomPlanRequest,
  getPlatformCustomPlanRequests,
} from "../custom-plans/controllers/custom-plans.controller.js";

export const subscriptionsRoutes = Router();
subscriptionsRoutes.get("/subscription-plans", plans(true));
subscriptionsRoutes.get("/subscription-plans/:planSlug", plan(true));

const owner = "/businesses/:businessSlug/subscription";
subscriptionsRoutes.get(owner, getOwnerSubscription);
subscriptionsRoutes.post(owner + "/trial", trial);
subscriptionsRoutes.post(owner + "/checkout", checkout);
subscriptionsRoutes.post(owner + "/renew", renew);
subscriptionsRoutes.post(owner + "/cancel", cancel);
subscriptionsRoutes.post(owner + "/change-plan", changePlan);
subscriptionsRoutes.get(owner + "/invoices", history("invoices"));
subscriptionsRoutes.get(owner + "/payments", history("payments"));
subscriptionsRoutes.get(owner + "/events", history("events"));
subscriptionsRoutes.post(owner + "/invoices/:invoiceSlug/checkout", providerCheckoutUnavailable);

// Customer custom-plan request & private offer acceptance
subscriptionsRoutes.post("/businesses/:businessSlug/custom-plan-requests", postBusinessCustomPlanRequest);
subscriptionsRoutes.get("/businesses/:businessSlug/custom-plan-offers", getBusinessCustomPlanOffers);
subscriptionsRoutes.post("/businesses/:businessSlug/custom-plan-offers/:offerSlug/accept", postAcceptBusinessCustomPlanOffer);

// Platform administration: plans, versions, lifecycle, feature registry, custom plans
subscriptionsRoutes.get("/platform/subscription-features", getPlatformFeatures);
subscriptionsRoutes.get("/platform/subscription-plans", plans(false));
subscriptionsRoutes.post("/platform/subscription-plans", createPlatformPlan);
subscriptionsRoutes.get("/platform/subscription-plans/:planSlug", plan(false));
subscriptionsRoutes.patch("/platform/subscription-plans/:planSlug", changePlatformPlan);
subscriptionsRoutes.post("/platform/subscription-plans/:planSlug/versions", publishPlatformVersion);
subscriptionsRoutes.post("/platform/subscription-plans/:planSlug/duplicate", duplicatePlatformPlan);
subscriptionsRoutes.get("/platform/subscription-plans/:planSlug/preview", previewPlatformPlan);
subscriptionsRoutes.post(
  "/platform/subscription-plans/:planSlug/publish",
  setPlatformPlanLifecycle("published", "subscription.plan_published", "SUBSCRIPTION_PLAN_PUBLISHED"),
);
subscriptionsRoutes.post(
  "/platform/subscription-plans/:planSlug/unpublish",
  setPlatformPlanLifecycle("draft", "subscription.plan_unpublished", "SUBSCRIPTION_PLAN_UNPUBLISHED"),
);
subscriptionsRoutes.post(
  "/platform/subscription-plans/:planSlug/archive",
  setPlatformPlanLifecycle("archived", "subscription.plan_archived", "SUBSCRIPTION_PLAN_ARCHIVED"),
);

subscriptionsRoutes.get("/platform/custom-plan-requests", getPlatformCustomPlanRequests);
subscriptionsRoutes.post("/platform/custom-plan-requests/:requestSlug/reject", postRejectCustomPlanRequest);
subscriptionsRoutes.post("/platform/custom-plans", postPlatformCustomPlan);
subscriptionsRoutes.post("/platform/custom-plans/:planSlug/assign", postAssignCustomPlan);

subscriptionsRoutes.get("/platform/subscriptions", platformSubscriptions);
subscriptionsRoutes.get("/platform/subscriptions/:subscriptionSlug", platformSubscription);
subscriptionsRoutes.post("/platform/subscriptions/:subscriptionSlug/suspend", setSubscriptionSuspension(true));
subscriptionsRoutes.post("/platform/subscriptions/:subscriptionSlug/reactivate", setSubscriptionSuspension(false));
subscriptionsRoutes.get("/platform/subscription-revenue", platformRevenue);
