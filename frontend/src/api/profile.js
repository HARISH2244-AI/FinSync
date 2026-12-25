import { apiFetch } from "./client";

export const getProfile = () => apiFetch("/api/profile");
export const updateProfile = (data) =>
  apiFetch("/api/profile", { method: "PUT", body: JSON.stringify(data) });
export const changePassword = (data) =>
  apiFetch("/api/profile/password", { method: "PUT", body: JSON.stringify(data) });
export const updatePreferences = (data) =>
  apiFetch("/api/profile/preferences", { method: "PUT", body: JSON.stringify(data) });
