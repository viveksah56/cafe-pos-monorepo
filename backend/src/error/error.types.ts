import type { ApiFieldError } from "@/shared/http/api-response.types";

export interface AppErrorOptions extends ErrorOptions {
  errors?: ApiFieldError[];
  expose?: boolean;
}
