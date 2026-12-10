import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Ajv2020 } from "ajv/dist/2020.js";
import { inspectEnvelope } from "../../response-fixture.js";

type Schema = Record<string, unknown>;
type Content = Record<string, { schema?: Schema }>;
type Parameter = { name: string; in: "path" | "query" | "header"; required?: boolean; schema?: Schema };
type Operation = {
  parameters?: Parameter[];
  security?: unknown[];
  requestBody?: { required?: boolean; content: Content };
  responses: Record<string, { content?: Content }>;
};
type Definition = { openapi: string; security?: unknown[]; paths: Record<string, Record<string, Operation>>; components: Record<string, unknown> };
const methods = new Set(["get", "post", "put", "patch", "delete", "head", "options"]);
const spec = JSON.parse(readFileSync(new URL("../../../../docs/api/openapi.json", import.meta.url), "utf8")) as Definition;
assert.match(spec.openapi, /^3\.1\./);
const responseValidator = new Ajv2020({ strict: false, allErrors: true });
const requestValidator = new Ajv2020({ strict: false, allErrors: true, coerceTypes: true });
const addFormats = createRequire(import.meta.url)("ajv-formats") as typeof import("ajv-formats").default;
addFormats(responseValidator);
addFormats(requestValidator);

function resolve<T>(value: T): T {
  const ref = (value as { $ref?: string } | undefined)?.$ref;
  if (!ref) return value;
  assert.ok(ref.startsWith("#/"), "Expected a local OpenAPI reference");
  const target = ref.slice(2).split("/").reduce<unknown>((node, key) =>
    (node as Record<string, unknown>)[key.replaceAll("~1", "/").replaceAll("~0", "~")], spec);
  assert.ok(target, "Dangling OpenAPI reference " + ref);
  return resolve(target as T);
}

const definitions = Object.entries(spec.paths).flatMap(([path, verbs]) => Object.entries(verbs)
  .filter(([method]) => methods.has(method)).map(([method, operation]) => {
    const keys: string[] = [];
    const pattern = path.split("/").map(segment => {
      const key = /^\{(.+)\}$/.exec(segment)?.[1];
      if (key) { keys.push(key); return "([^/]+)"; }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("/");
    return { key: `${method.toUpperCase()} ${path}`, method, operation, keys, pattern: new RegExp(`^${pattern}$`) };
  }));

export const documented = new Set(definitions.map(item => item.key));
export const observed = new Map<string, Set<number>>();
const responseCache = new Map<string, ReturnType<typeof responseValidator.compile>>();
const requestCache = new Map<string, ReturnType<typeof requestValidator.compile>>();

function validate(schema: Schema, data: unknown, context: string, request = false) {
  const ajv = request ? requestValidator : responseValidator;
  const cache = request ? requestCache : responseCache;
  let compiled = cache.get(context);
  if (!compiled) {
    compiled = ajv.compile({ ...schema, components: spec.components });
    cache.set(context, compiled);
  }
  assert.ok(compiled(data), `${context}: ${ajv.errorsText(compiled.errors, { separator: "; " })}`);
}

export async function validateExchange(
  response: Response,
  request: { method: string; url: string; headers: Headers; body?: unknown; invalidRequest?: boolean },
) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/v2(?=\/)/, "");
  const entry = definitions.find(candidate => candidate.method === request.method.toLowerCase() && candidate.pattern.test(path));
  assert.ok(entry, `Undocumented operation ${request.method} ${path}`);
  const { operation, key } = entry;
  if (!request.invalidRequest) {
    const captures = entry.pattern.exec(path)!.slice(1);
    for (const parameter of operation.parameters ?? []) {
      const p = resolve(parameter);
      const name = p.name;
      const value = p.in === "path" ? decodeURIComponent(captures[entry.keys.indexOf(name)] ?? "")
        : p.in === "query" ? url.searchParams.get(name) : request.headers.get(name);
      if (value === null && !p.required) continue;
      assert.notEqual(value, null, `${key} requires ${name}`);
      if (p.schema) validate(p.schema, value, `${key} parameter ${name}`, true);
    }
    const protectedOperation = (operation.security ?? spec.security ?? []).some(requirements =>
      requirements && typeof requirements === "object" && Object.keys(requirements).length > 0);
    if (protectedOperation && response.ok) {
      assert.ok(request.headers.has("cookie") || request.headers.has("authorization"), `${key} requires authentication`);
    }
    const body = resolve(operation.requestBody);
    if (body?.required) assert.notEqual(request.body, undefined, `${key} requires a body`);
    if (body?.content["application/json"]?.schema && request.body !== undefined) {
      validate(body.content["application/json"].schema, request.body, `${key} request body`);
    }
  }
  const status = String(response.status);
  const declaration = resolve(operation.responses[status] ?? operation.responses[status[0] + "XX"] ?? operation.responses.default);
  assert.ok(declaration, `${key} HTTP ${status} is not documented`);
  const mime = response.headers.get("content-type")?.split(";")[0];
  const statuses = observed.get(key) ?? new Set<number>();
  const content = declaration.content ?? {};
  if (response.status === 204 || response.status === 304 || request.method === "HEAD") {
    assert.equal(await response.text(), "");
    statuses.add(response.status);
    observed.set(key, statuses);
    return null;
  }
  assert.ok(mime && Object.hasOwn(content, mime), `${key} HTTP ${status} undeclared content type ${mime}`);
  if (mime !== "application/json") {
    assert.ok((await response.arrayBuffer()).byteLength > 0);
    statuses.add(response.status);
    observed.set(key, statuses);
    return null;
  }
  const schema = content[mime]?.schema;
  assert.ok(schema, `${key} HTTP ${status} requires a response schema`);
  const body = await response.json();
  const envelope = inspectEnvelope(response, body);
  assert.match(envelope.meta.timestamp, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.match(envelope.meta.requestId, /^req-.+/);
  assert.match(envelope.code, /^[A-Z][A-Z0-9_]+$/);
  validate(schema, body, `${key} HTTP ${status}`);
  statuses.add(response.status);
  observed.set(key, statuses);
  return envelope;
}
