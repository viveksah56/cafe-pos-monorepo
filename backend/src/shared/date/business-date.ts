export function businessDate(timeZone: string, now = new Date()): Date {
  return new Date(new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short" }).format(now) + "T00:00:00Z");
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
