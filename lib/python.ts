// Small helpers that behave exactly like their Python versions, so both programs give the same numbers.

/** Python's round(x, d): an exact half goes to the even digit (12.5 -> 12), unlike JavaScript. For x >= 0. */
export function pyRound(x: number, d = 0): number {
  const [whole, decimals] = x.toFixed(60).split(".");
  if (/^50*$/.test(decimals.slice(d))) {
    const down = BigInt(whole + decimals.slice(0, d));
    return Number(down % 2n === 0n ? down : down + 1n) / 10 ** d;
  }
  return Number(x.toFixed(d));
}

/** Python's Counter(items).most_common(): most frequent first; equal counts keep first-seen order. */
export function mostCommon<T>(items: readonly T[]): [T, number][] {
  const counts = new Map<T, number>();
  for (const i of items) counts.set(i, (counts.get(i) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}
