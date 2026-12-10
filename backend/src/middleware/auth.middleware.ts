import type { NextFunction, Request, Response } from "express";
import { requireOrigin, staffRequest } from "@/modules/access-control/services/auth-policy";
import type { Permission } from "@/modules/access-control/services/roles";

export function requireAllowedOrigin(req: Request, _res: Response, next: NextFunction) {
  requireOrigin(req);
  next();
}

export function requireStaffPermission(permission: Permission) {
  return async (req: Request, res: Response, next: NextFunction) => {
    res.locals.actor = await staffRequest(req, permission);
    next();
  };
}
