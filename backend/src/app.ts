import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { browserOrigins, isHealthProbe, requireSecureIngress, trustProxy } from "@/config/security.config";
import { credentialLimit } from "@/middleware/rate-limit.middleware";
import { env } from "@/config/env";
import { Problem, handleError, handleNotFound } from "@/error/index";
import { requestContext } from "@/middleware/request-context.middleware";
import v1Routes from "@/routes/v1.routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  if (env.TRUST_PROXY_HOPS) app.set("trust proxy", trustProxy);
  app.use(requestContext);
  if (env.ENABLE_LEGACY_API_V1) {
    app.use("/api/v1", (_req, res, next) => {
      res.locals.legacyApiResponse = true;
      next();
    });
  }
  app.use(helmet({
    strictTransportSecurity: env.NODE_ENV === "production" ? { maxAge: 31536000 } : false,
    contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : { directives: { upgradeInsecureRequests: null } },
  }));
  app.use(requireSecureIngress);
  app.use(browserOrigins);
  const generalLimit = credentialLimit("RATE_LIMIT_EXCEEDED", env.RATE_LIMIT_GENERAL);
  app.use((req, res, next) => {
    if (isHealthProbe(req)) return next();
    return generalLimit(req, res, next);
  });
  app.use((req, _res, next) => {
    const hasBody = (Number(req.get("Content-Length")) > 0 || Boolean(req.get("Transfer-Encoding")));
    if (hasBody && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !req.is("application/json")) {
      return next(new Problem(415, "UNSUPPORTED_MEDIA_TYPE", "Use application/json for the request body"));
    }
    next();
  });
  app.use(express.json({ limit: env.REQUEST_BODY_LIMIT_BYTES }));
  app.use(cookieParser());

  app.use(["/api/v1", "/api/v2"], v1Routes);
  app.use(handleNotFound);
  app.use(handleError);
  return app;
}
