import { apiFetch } from "./client";

export const getBankAccounts = () => apiFetch("/api/bank-accounts");
export const createBankAccount = (data) =>
  apiFetch("/api/bank-accounts", { method: "POST", body: JSON.stringify(data) });
export const setPrimaryBankAccount = (id) =>
  apiFetch(`/api/bank-accounts/${id}/primary`, { method: "PUT" });
export const addSandboxBankFunds = (id, amount) =>
  apiFetch(`/api/bank-accounts/${id}/fund`, { method: "POST", body: JSON.stringify({ amount }) });
export const deleteBankAccount = (id) =>
  apiFetch(`/api/bank-accounts/${id}`, { method: "DELETE" });
