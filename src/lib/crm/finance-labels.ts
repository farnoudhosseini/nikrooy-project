// farnoudhosseini */ Texts of the finance screens. They live apart from the service, so a client component can
// show them without loading the server-only code.
import { toPersianDigits } from "@/lib/persian-date";
import type { CommissionBasis, PaymentMethod } from "./types";

export const paymentMethods: PaymentMethod[] = ["cash", "card", "transfer", "cheque"];

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: "نقدی",
  card: "کارت‌خوان",
  transfer: "انتقال بانکی",
  cheque: "چک",
};

export const managerBasisLabels: Record<CommissionBasis, string> = {
  sales: "مبلغ وصولی",
  commission: "پورسانت کارشناس",
};

export const formatMoney = (value: number): string => `${toPersianDigits(value.toLocaleString("en-US"))} تومان`;
