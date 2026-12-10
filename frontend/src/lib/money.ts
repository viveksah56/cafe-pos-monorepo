export const saleCurrency = "NPR";

const currency = new Intl.NumberFormat("en-NP", { style: "currency", currency: saleCurrency });

export const money = (paisa: number) => currency.format(paisa / 100);

export function parseCash(value: string) {
  const clean = value.trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  const paisa = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return paisa <= 2_147_483_647 ? paisa : null;
}
