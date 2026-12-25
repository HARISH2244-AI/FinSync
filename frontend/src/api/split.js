import { apiFetch } from "./client";

export const getSplitGroups = () => apiFetch("/api/split-groups");
export const getSplitGroup = (id) => apiFetch(`/api/split-groups/${id}`);
export const createSplitGroup = (data) =>
  apiFetch("/api/split-groups", { method: "POST", body: JSON.stringify(data) });
export const addSplitMember = (groupId, data) =>
  apiFetch(`/api/split-groups/${groupId}/members`, { method: "POST", body: JSON.stringify(data) });
export const addSplitExpense = (groupId, data) =>
  apiFetch(`/api/split-groups/${groupId}/expenses`, { method: "POST", body: JSON.stringify(data) });
export const settleSplitShare = (groupId, expenseId, shareId) =>
  apiFetch(`/api/split-groups/${groupId}/expenses/${expenseId}/shares/${shareId}/settle`, {
    method: "POST",
  });
export const remindSplitShare = (groupId, expenseId, shareId) =>
  apiFetch(`/api/split-groups/${groupId}/expenses/${expenseId}/shares/${shareId}/remind`, {
    method: "POST",
  });
export const deleteSplitExpense = (groupId, expenseId) =>
  apiFetch(`/api/split-groups/${groupId}/expenses/${expenseId}`, { method: "DELETE" });
export const deleteSplitGroup = (id) =>
  apiFetch(`/api/split-groups/${id}`, { method: "DELETE" });
