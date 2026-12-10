export const logger = {
  info(event: string, fields: Record<string, string | number> = {}) {
    console.info(JSON.stringify({ level: "info", event, ...fields }));
  },
  error(event: string, fields: Record<string, string | number> = {}) {
    console.error(JSON.stringify({ level: "error", event, ...fields }));
  },
};
