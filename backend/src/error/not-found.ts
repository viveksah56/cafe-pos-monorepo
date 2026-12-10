import type { RequestHandler } from "express";
import { ErrorCodes } from "./error.codes.js";
import { Problem } from "@/error/app.error";

export const handleNotFound: RequestHandler = (_req, _res, next) => {
  next(new Problem(404, ErrorCodes.NOT_FOUND, "Route not found"));
};
