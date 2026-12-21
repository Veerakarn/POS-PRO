export function netSalesSatang(bill: { totalSatang: number; refunds: readonly { amountSatang: number }[] }) {
  return bill.totalSatang - bill.refunds.reduce((sum, refund) => sum + refund.amountSatang, 0);
}
