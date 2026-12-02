export type DiscountType = "NONE" | "AMOUNT" | "PERCENT";

export function calculateDiscountAmount(
  baseAmount: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (discountType === "NONE" || discountValue <= 0 || baseAmount <= 0) {
    return 0;
  }
  if (discountType === "PERCENT") {
    if (discountValue > 100) {
      throw new Error("Persentase diskon tidak boleh melebihi 100%.");
    }
    return Number(((baseAmount * discountValue) / 100).toFixed(2));
  }
  return Number(Math.min(baseAmount, discountValue).toFixed(2));
}

export interface SaleLineInput {
  productId: string;
  unitPrice: number;
  quantity: number;
  discountType: DiscountType;
  discountValue: number;
}

export interface CalculatedSaleLine extends SaleLineInput {
  discountAmount: number;
  lineTotal: number;
}

export function calculateSaleTotals(
  items: SaleLineInput[],
  orderDiscountType: DiscountType,
  orderDiscountValue: number
) {
  const calculatedItems: CalculatedSaleLine[] = items.map((item) => {
    const grossLine = Number((item.unitPrice * item.quantity).toFixed(2));
    const discountAmount = calculateDiscountAmount(
      grossLine,
      item.discountType,
      item.discountValue
    );
    const lineTotal = Number(Math.max(0, grossLine - discountAmount).toFixed(2));
    return {
      ...item,
      discountAmount,
      lineTotal,
    };
  });

  const subtotalAmount = Number(
    calculatedItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2)
  );
  const orderDiscountAmount = calculateDiscountAmount(
    subtotalAmount,
    orderDiscountType,
    orderDiscountValue
  );
  const totalAmount = Number(
    Math.max(0, subtotalAmount - orderDiscountAmount).toFixed(2)
  );

  return {
    items: calculatedItems,
    subtotalAmount,
    discountAmount: orderDiscountAmount,
    totalAmount,
  };
}
