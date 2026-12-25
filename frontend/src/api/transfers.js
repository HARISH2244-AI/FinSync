import { apiFetch } from "./client";

export const getTransfers = () => apiFetch("/api/transfers");
export const getTransferByRef = (ref) => apiFetch(`/api/transfers/${ref}`);
export const executeTransfer = (data) =>
  apiFetch("/api/transfers", { method: "POST", body: JSON.stringify(data) });
