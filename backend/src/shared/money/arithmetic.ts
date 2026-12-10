import { Problem } from "@/error/app.error";

export const maxPaisa = 2_147_483_647;

export function minorUnits(value: number): bigint {
  if (!Number.isSafeInteger(value) || value < 0 || value > maxPaisa) {
    throw new Problem(400, "INVALID_MONETARY_AMOUNT", "Use a whole number of paisa within the supported range.");
  }
  return BigInt(value);
}

export function checkedPaisa(value: bigint): number {
  if (value < 0n || value > BigInt(maxPaisa)) {
    throw new Problem(400, "MONETARY_LIMIT", "The result exceeds the supported range in paisa.");
  }
  return Number(value);
}

// Largest remainder. Callers pass weights in their persisted allocation order.
export function allocatePaisa(amount: number, weights: readonly number[]): number[] {
  const value = minorUnits(amount);
  let shares = weights.map(minorUnits);
  if (shares.length === 0 && value !== 0n) throw new Problem(400, "INVALID_ALLOCATION", "Choose at least one allocation target.");
  if (value === 0n) return weights.map(() => 0);
  if (shares.every(weight => weight === 0n)) shares = shares.map(() => 1n);
  const denominator = shares.reduce((sum, weight) => sum + weight, 0n);
  const allocated = shares.map((weight, index) => {
    const numerator = value * weight;
    return { index, amount: Number(numerator / denominator), remainder: numerator % denominator };
  });
  const residual = amount - allocated.reduce((sum, part) => sum + part.amount, 0);
  const rank = [...allocated].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  for (const part of rank.slice(0, residual)) part.amount++;
  return allocated.map(part => part.amount);
}
