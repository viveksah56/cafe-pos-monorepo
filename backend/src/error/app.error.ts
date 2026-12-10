import type { AppErrorOptions } from "./error.types.js";

export class AppError extends Error {
  readonly errors;
  readonly expose;

  constructor(
    readonly status: number,
    readonly code: string,
    readonly title: string,
    options: AppErrorOptions = {},
  ) {
    super(title, { cause: options.cause });
    this.name = new.target.name;
    this.errors = options.errors;
    this.expose = options.expose ?? true;
  }
}

export class Problem extends AppError {}
