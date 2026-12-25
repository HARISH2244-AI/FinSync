import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  XCircle,
  ArrowDownLeft,
  Users,
  Wallet,
  Shield,
  CheckCheck,
  Trash2,
} from "lucide-react";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from "../api/notifications";
import { useNotifications } from "../context/NotificationContext";
import { useToast } from "../context/ToastContext";
import { formatDateTime, formatINR } from "../utils/format";

const FILTER_TABS = [
  { id: "ALL", label: "All" },
  { id: "UNREAD", label: "Unread" },
  { id: "PAYMENTS", label: "Payments" },
  { id: "SPLITS", label: "Splits" },
  { id: "ACCOUNT", label: "Account" },
];

function getNotifVisual(type) {
  switch (type) {
    case "PAYMENT_SUCCESS":
      return { Icon: CheckCircle2, bg: "var(--color-success-bg)", color: "var(--color-success)" };
    case "PAYMENT_FAILED":
      return { Icon: XCircle, bg: "var(--color-danger-bg)", color: "var(--color-danger)" };
    case "MONEY_RECEIVED":
      return { Icon: ArrowDownLeft, bg: "var(--color-success-bg)", color: "var(--color-success)" };
    case "SPLIT_CREATED":
    case "SPLIT_REMINDER":
    case "SPLIT_SETTLED":
      return { Icon: Users, bg: "var(--color-primary-light)", color: "var(--color-primary)" };
    case "WALLET":
      return { Icon: Wallet, bg: "var(--color-info-bg)", color: "var(--color-info)" };
    default:
      return { Icon: Shield, bg: "var(--color-warning-bg)", color: "var(--color-warning)" };
  }
}

function Notifications() {
  const { setUnreadCount } = useNotifications();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await getNotifications();
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch (err) {
      showToast(err.message || "Failed to load notifications", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkRead = async (id) => {
    await markNotificationRead(id);
    load();
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead();
    showToast("All notifications marked as read", "success");
    load();
  };

  const handleDelete = async (id) => {
    await deleteNotification(id);
    load();
  };

  const filtered = items.filter((n) => {
    if (filter === "UNREAD") return !n.isRead;
    if (filter === "PAYMENTS") {
      return ["PAYMENT_SUCCESS", "PAYMENT_FAILED", "MONEY_RECEIVED", "WALLET", "PENDING_PAYMENT"].includes(n.type);
    }
    if (filter === "SPLITS") return n.type?.startsWith("SPLIT_");
    if (filter === "ACCOUNT") return n.type === "ACCOUNT";
    return true;
  });

  const unreadCountLocal = items.filter((n) => !n.isRead).length;

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCountLocal} unread notification${unreadCountLocal === 1 ? "" : "s"}`}
        right={
          unreadCountLocal > 0 && (
            <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={handleMarkAll}>
              <CheckCheck size={15} /> Mark all read
            </button>
          )
        }
      />

      <div className="tx-pills" style={{ marginBottom: 18 }}>
        {FILTER_TABS.map((t) => (
          <button key={t.id} type="button" className={`tx-pill ${filter === t.id ? "active" : ""}`} onClick={() => setFilter(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="fs-card">
        {loading ? (
          <div className="fs-skeleton" style={{ height: 220 }} />
        ) : filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: "48px 16px" }}>
            <Bell size={34} style={{ opacity: 0.35, marginBottom: 10 }} />
            <p style={{ margin: 0 }}>You&apos;re all caught up! No notifications here.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((n) => {
              const { Icon, bg, color } = getNotifVisual(n.type);
              return (
                <div
                  key={n.id}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                    padding: "14px 16px",
                    borderRadius: 16,
                    border: `1px solid ${n.isRead ? "var(--color-border)" : "rgba(108,59,245,0.4)"}`,
                    background: n.isRead ? "var(--color-surface-subtle)" : "var(--color-primary-light)",
                    transition: "all 0.2s ease",
                  }}
                >
                  <span style={{ width: 42, height: 42, borderRadius: 13, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={20} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 14.5 }}>{n.title}</strong>
                      {!n.isRead && (
                        <span className="fs-badge fs-badge-primary" style={{ fontSize: 10, padding: "2px 7px" }}>New</span>
                      )}
                      {n.amount && (
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-primary)" }}>
                          {formatINR(n.amount)}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: "4px 0 6px", fontSize: 13.5, color: "var(--color-text-secondary)" }}>{n.message}</p>
                    <span style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                      {formatDateTime(n.createdAt)}{n.referenceId ? ` · Ref: ${n.referenceId}` : ""}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    {!n.isRead && (
                      <button type="button" className="fs-btn fs-btn-ghost fs-btn-sm" onClick={() => handleMarkRead(n.id)}>
                        Mark read
                      </button>
                    )}
                    <button type="button" className="fs-icon-btn" style={{ width: 32, height: 32 }} onClick={() => handleDelete(n.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default Notifications;
