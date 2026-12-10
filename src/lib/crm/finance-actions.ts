"use server";

// farnoudhosseini */ Server actions of the finance screens. Each one reads the current account first; the service
// checks the permission and the scope again, so a direct call from the browser changes nothing.
import { revalidatePath } from "next/cache";
import { addPayment, cancelSale, correctPayment, createSale } from "./finance";
import { saveAgentRate, saveCommissionRule } from "./commission";
import { closePeriod } from "./periods";
import { getCurrentUser } from "./session";

function refresh(saleId?: string) {
  revalidatePath("/panel/crm/finance");
  revalidatePath("/panel/crm/commission");
  revalidatePath("/panel/crm");
  if (saleId) revalidatePath(`/panel/crm/finance/${saleId}`);
}

export async function createSaleAction(leadId: string, totalAmount: number, soldAt: string, note: string) {
  const actor = await getCurrentUser();
  const result = createSale({ leadId, totalAmount, soldAt, note }, actor);
  refresh(result.ok ? result.data.id : undefined);

  return result;
}

export async function addPaymentAction(
  saleId: string,
  input: { amount: number; method: string; paidAt: string; receiptNo: string; note: string },
) {
  const actor = await getCurrentUser();
  const result = addPayment(saleId, input, actor);
  refresh(saleId);

  return result;
}

export async function correctPaymentAction(paymentId: string, amount: number, reason: string, saleId: string) {
  const actor = await getCurrentUser();
  const result = correctPayment(paymentId, { amount, reason }, actor);
  refresh(saleId);

  return result;
}

export async function cancelSaleAction(saleId: string, reason: string) {
  const actor = await getCurrentUser();
  const result = cancelSale(saleId, reason, actor);
  refresh(saleId);

  return result;
}

export async function saveCommissionRuleAction(input: {
  effectiveFrom: string;
  agentRate: number;
  managerBasis: string;
  managerRate: number;
  note: string;
}) {
  const actor = await getCurrentUser();
  const result = saveCommissionRule(input, actor);
  refresh();

  return result;
}

export async function closePeriodAction(month: string) {
  const actor = await getCurrentUser();
  const result = closePeriod(month, actor);
  refresh();
  revalidatePath("/panel/crm/history");

  return result;
}

export async function saveAgentRateAction(input: { userId: string; effectiveFrom: string; rate: number; note: string }) {
  const actor = await getCurrentUser();
  const result = saveAgentRate(input, actor);
  refresh();

  return result;
}

