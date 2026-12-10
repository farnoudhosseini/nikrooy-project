"use server";

// farnoudhosseini */ Server actions of the customer file. The screen never touches SQL.
import { customerProfile, duplicateCustomers, listCustomers, mergeCustomers, saveCustomer } from "./customers";

export async function loadCustomersAction(input: { search?: string; onlyDebt?: boolean; onlyPhoneless?: boolean }) {
  return listCustomers(input);
}

export async function customerProfileAction(id: string) {
  return customerProfile(id);
}

export async function duplicateCustomersAction() {
  return duplicateCustomers();
}

export async function saveCustomerAction(input: {
  id: string;
  name: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
}) {
  return saveCustomer(input);
}

export async function mergeCustomersAction(targetId: string, sourceIds: string[]) {
  return mergeCustomers(targetId, sourceIds);
}
