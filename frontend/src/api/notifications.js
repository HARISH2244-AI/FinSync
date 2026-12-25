import { apiFetch } from "./client";

export const getNotifications = () => apiFetch("/api/notifications");
export const getUnreadCount = () => apiFetch("/api/notifications/unread-count");
export const markNotificationRead = (id) =>
  apiFetch(`/api/notifications/${id}/read`, { method: "PUT" });
export const markAllNotificationsRead = () =>
  apiFetch("/api/notifications/read-all", { method: "PUT" });
export const deleteNotification = (id) =>
  apiFetch(`/api/notifications/${id}`, { method: "DELETE" });
