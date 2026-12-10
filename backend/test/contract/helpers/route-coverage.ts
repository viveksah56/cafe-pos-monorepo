import { Router } from "express";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { documented, observed } from "./openapi-validator.js";

type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: Layer[] } };

export function observeRouteMounts() {
  const mounts = new WeakMap<Layer, string[]>();
  const original = Router.prototype.use as (...args: unknown[]) => unknown;
  Router.prototype.use = function (this: { stack: Layer[] }, ...args: unknown[]) {
    const offset = this.stack.length;
    const first = args[0];
    const paths = typeof first === "string" ? [first] : Array.isArray(first) && first.every(value => typeof value === "string") ? first : [""];
    const result = original.apply(this, args);
    for (const layer of this.stack.slice(offset)) mounts.set(layer, paths);
    return result;
  };
  return {
    restore: () => { Router.prototype.use = original; },
    implemented(app: { router: { stack: unknown[] } }) {
      const routes = new Set<string>();
      function visit(stack: Layer[], prefix: string) {
        for (const layer of stack) {
          if (layer.route) {
            const path = (prefix + layer.route.path).replace(/\/$/, "");
            if (!path.startsWith("/api/v2/")) continue;
            for (const [method, active] of Object.entries(layer.route.methods)) if (active) {
              routes.add(method.toUpperCase() + " " + path.slice(7).replace(/:([A-Za-z0-9_]+)/g, "{$1}"));
            }
          } else if (layer.handle?.stack) {
            for (const path of mounts.get(layer) ?? [""]) visit(layer.handle.stack, prefix + path);
          }
        }
      }
      visit(app.router.stack as Layer[], "");
      return routes;
    },
  };
}

export function writeCoverage(implemented: Set<string>) {
  const sorted = (values: Iterable<string>) => [...values].sort();
  const report = {
    documentedTested: Object.fromEntries(sorted(observed.keys()).map(key => [key, [...observed.get(key)!].sort()])),
    documentedUntested: sorted([...documented].filter(key => !observed.has(key))),
    implementedUndocumented: sorted([...implemented].filter(key => !documented.has(key))),
    documentedUnimplemented: sorted([...documented].filter(key => !implemented.has(key))),
    exceptions: ["Legacy v1 can use its original envelope; tests use v2", "204 and HEAD are bodyless", "PDF and CSV are validated by MIME and nonempty content",
      "Provider redirects and forms are data; no outbound payment requests or live third-party callbacks are part of this contract suite"],
  };
  const output = process.env.CONTRACT_REPORT_PATH ?? "/tmp/cafepos-web001-contract.json";
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  return report;
}
