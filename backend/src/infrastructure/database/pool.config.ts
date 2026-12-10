export type DatabasePoolConfig = {
  connectionString: string;
  connectionTimeoutMillis: number;
  idleTimeoutMillis: number;
  max: number;
};

export function buildPoolConfig(input: {
  connectionString: string;
  max?: number;
  connectionTimeoutMillis?: number;
  idleTimeoutMillis?: number;
}): DatabasePoolConfig {
  const max = Math.min(Math.max(Math.trunc(input.max ?? 10), 1), 100);
  const connectionTimeoutMillis = Math.max(Math.trunc(input.connectionTimeoutMillis ?? 3000), 500);
  const idleTimeoutMillis = Math.max(Math.trunc(input.idleTimeoutMillis ?? 30_000), 1000);
  return {
    connectionString: input.connectionString,
    connectionTimeoutMillis,
    idleTimeoutMillis,
    max,
  };
}
