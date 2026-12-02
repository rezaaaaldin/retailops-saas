export function computeNextBalance(
  currentQty: number,
  delta: number,
  allowNegativeStock: boolean
): { ok: true; nextQty: number } | { ok: false; error: string } {
  const nextQty = Number((currentQty + delta).toFixed(3));
  if (nextQty < 0 && !allowNegativeStock) {
    return {
      ok: false,
      error: `Stok tidak mencukupi (tersedia: ${currentQty}, diminta keluar: ${Math.abs(delta)}).`,
    };
  }
  return { ok: true, nextQty };
}

export function calculateWeightedAverageCost(
  currentQty: number,
  currentAvgCost: number | null,
  incomingQty: number,
  incomingUnitCost: number | undefined
): number | null {
  if (incomingUnitCost === undefined) {
    return currentAvgCost;
  }
  if (incomingQty <= 0) {
    return currentAvgCost;
  }
  const safeCurrentQty = Math.max(0, currentQty);
  if (safeCurrentQty === 0 || currentAvgCost === null) {
    return Number(incomingUnitCost.toFixed(2));
  }
  const totalValue =
    safeCurrentQty * currentAvgCost + incomingQty * incomingUnitCost;
  const totalQty = safeCurrentQty + incomingQty;
  return Number((totalValue / totalQty).toFixed(2));
}

export function isLowStock(quantity: number, minStock: number): boolean {
  return minStock > 0 && quantity <= minStock;
}
