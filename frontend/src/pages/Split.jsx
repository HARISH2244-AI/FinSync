import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  Trash2,
  CheckCircle2,
  Bell,
  Clock,
  UserPlus,
  Receipt,
  X,
} from "lucide-react";
import {
  getSplitGroups,
  createSplitGroup,
  addSplitMember,
  addSplitExpense,
  settleSplitShare,
  remindSplitShare,
  deleteSplitExpense,
  deleteSplitGroup,
} from "../api/split";
import { useNotifications } from "../context/NotificationContext";
import { useToast } from "../context/ToastContext";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import { formatINR, formatDateTime, getInitials } from "../utils/format";
import "./Split.css";

function Split({ defaultTab = "groups" }) {
  const { refreshUnread } = useNotifications();
  const { showToast } = useToast();

  const [tab, setTab] = useState(defaultTab); // groups | history
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create Group Modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [memberDrafts, setMemberDrafts] = useState(["You", "", "", ""]);

  // Add Member Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", mobileNumber: "", upiId: "" });

  // Add Bill Modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billDesc, setBillDesc] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billPaidBy, setBillPaidBy] = useState("");
  const [splitMode, setSplitMode] = useState("EQUAL"); // EQUAL | CUSTOM
  const [participantIds, setParticipantIds] = useState([]);
  const [customShares, setCustomShares] = useState({});

  const loadGroups = async (keepId) => {
    try {
      const data = await getSplitGroups();
      setGroups(data);
      const targetId = keepId || selectedGroupId;
      if (targetId && data.some((g) => g.id === targetId)) {
        setSelectedGroupId(targetId);
      } else if (data.length > 0) {
        setSelectedGroupId(data[0].id);
      } else {
        setSelectedGroupId(null);
      }
    } catch (err) {
      setError(err.message || "Failed to load split groups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || null;

  const openBillModal = () => {
    if (!selectedGroup) return;
    setBillDesc("");
    setBillAmount("");
    setSplitMode("EQUAL");
    setBillPaidBy(String(selectedGroup.members[0]?.id || ""));
    setParticipantIds(selectedGroup.members.map((m) => m.id));
    setCustomShares({});
    setBillModalOpen(true);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const names = memberDrafts.map((m) => m.trim()).filter(Boolean);
    if (!groupName.trim() || names.length === 0) {
      showToast("Enter a group name and at least one member.", "error");
      return;
    }
    try {
      const created = await createSplitGroup({
        name: groupName.trim(),
        description: groupDesc.trim(),
        memberNames: names,
      });
      showToast(`Group "${created.name}" created!`, "success");
      setGroupModalOpen(false);
      setGroupName("");
      setGroupDesc("");
      setMemberDrafts(["You", "", "", ""]);
      await loadGroups(created.id);
    } catch (err) {
      showToast(err.message || "Failed to create group", "error");
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedGroup || !newMember.name.trim()) return;
    try {
      await addSplitMember(selectedGroup.id, newMember);
      showToast(`${newMember.name} added to ${selectedGroup.name}`, "success");
      setMemberModalOpen(false);
      setNewMember({ name: "", mobileNumber: "", upiId: "" });
      loadGroups(selectedGroup.id);
    } catch (err) {
      showToast(err.message || "Failed to add member", "error");
    }
  };

  const parsedBillAmt = parseFloat(billAmount) || 0;
  const perPersonEqual = participantIds.length > 0 ? parsedBillAmt / participantIds.length : 0;
  const customSum = Object.entries(customShares).reduce((s, [, v]) => s + (parseFloat(v) || 0), 0);
  const customRemaining = parsedBillAmt - customSum;

  const handleAddBill = async (e) => {
    e.preventDefault();
    if (!selectedGroup) return;
    if (!billDesc.trim() || parsedBillAmt <= 0) {
      showToast("Enter a valid bill description and amount.", "error");
      return;
    }

    let payload = {
      description: billDesc.trim(),
      amount: parsedBillAmt,
      paidByMemberId: Number(billPaidBy),
      splitMode,
    };

    if (splitMode === "EQUAL") {
      if (participantIds.length === 0) {
        showToast("Select at least one participant.", "error");
        return;
      }
      payload.participantMemberIds = participantIds;
    } else {
      if (Math.abs(customRemaining) > 0.05) {
        showToast(`Custom shares must total ${formatINR(parsedBillAmt)} (currently ${formatINR(customSum)})`, "error");
        return;
      }
      payload.shares = selectedGroup.members
        .filter((m) => (parseFloat(customShares[m.id]) || 0) > 0)
        .map((m) => ({
          memberId: m.id,
          shareAmount: parseFloat(customShares[m.id]),
        }));
    }

    try {
      await addSplitExpense(selectedGroup.id, payload);
      showToast("Split bill added!", "success");
      setBillModalOpen(false);
      await Promise.all([loadGroups(selectedGroup.id), refreshUnread()]);
    } catch (err) {
      showToast(err.message || "Failed to add bill", "error");
    }
  };

  const handleSettleShare = async (groupId, expenseId, shareId) => {
    try {
      await settleSplitShare(groupId, expenseId, shareId);
      showToast("Payment marked as settled!", "success");
      await Promise.all([loadGroups(groupId), refreshUnread()]);
    } catch (err) {
      showToast(err.message || "Failed to settle share", "error");
    }
  };

  const handleRemind = async (groupId, expenseId, shareId) => {
    try {
      const res = await remindSplitShare(groupId, expenseId, shareId);
      showToast(res.message || "Reminder sent!", "info");
      refreshUnread();
    } catch (err) {
      showToast(err.message || "Failed to send reminder", "error");
    }
  };

  const handleDeleteExpense = async (groupId, expenseId) => {
    try {
      await deleteSplitExpense(groupId, expenseId);
      showToast("Bill removed", "info");
      loadGroups(groupId);
    } catch (err) {
      showToast(err.message || "Failed to delete bill", "error");
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await deleteSplitGroup(groupId);
      showToast("Group deleted", "info");
      loadGroups();
    } catch (err) {
      showToast(err.message || "Failed to delete group", "error");
    }
  };

  const allExpenses = groups.flatMap((g) =>
    (g.expenses || []).map((e) => ({ ...e, groupName: g.name, groupId: g.id }))
  ).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  const toggleParticipant = (id) => {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalPendingAll = groups.reduce((s, g) => s + Number(g.totalPendingAmount || 0), 0);

  return (
    <AppShell>
      <PageHeader
        title="Split Bills"
        subtitle={`Create groups, split equally or custom, track settlements · Pending: ${formatINR(totalPendingAll)}`}
        right={
          <button type="button" className="fs-btn fs-btn-primary" onClick={() => setGroupModalOpen(true)}>
            <Plus size={17} /> New Group
          </button>
        }
      />

      {error && <p className="auth-error" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="sp-tabs">
        <button type="button" className={`sp-tab ${tab === "groups" ? "active" : ""}`} onClick={() => setTab("groups")}>
          Groups &amp; Settlements ({groups.length})
        </button>
        <button type="button" className={`sp-tab ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
          Split History ({allExpenses.length})
        </button>
      </div>

      {tab === "groups" ? (
        loading ? (
          <div className="fs-skeleton" style={{ height: 260 }} />
        ) : groups.length === 0 ? (
          <div className="fs-card" style={{ textAlign: "center", padding: "52px 24px" }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "var(--color-primary-light)", color: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
              <Users size={30} />
            </div>
            <h2 style={{ margin: "0 0 8px" }}>No split groups yet</h2>
            <p style={{ margin: "0 0 20px", color: "var(--color-text-muted)", maxWidth: 440, marginInline: "auto" }}>
              Example: Create a &ldquo;Weekend Dinner&rdquo; group with 4 friends, enter a ₹2,000 bill, and split it equally at ₹500 each!
            </p>
            <button type="button" className="fs-btn fs-btn-primary" onClick={() => setGroupModalOpen(true)}>
              <Plus size={17} /> Create First Group
            </button>
          </div>
        ) : (
          <div className="sp-layout">
            {/* Groups List */}
            <div className="fs-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>Your Groups</h3>
              {groups.map((g) => {
                const total = Number(g.totalBillAmount || 0);
                const settled = Number(g.totalSettledAmount || 0);
                const pct = total > 0 ? Math.min(100, Math.round((settled / total) * 100)) : 100;
                return (
                  <button
                    key={g.id}
                    type="button"
                    className={`sp-group-item ${selectedGroup?.id === g.id ? "active" : ""}`}
                    onClick={() => setSelectedGroupId(g.id)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 14.5, color: "var(--color-text)" }}>{g.name}</strong>
                      <span className={`fs-badge ${Number(g.totalPendingAmount || 0) > 0 ? "fs-badge-warning" : "fs-badge-success"}`} style={{ fontSize: 10.5 }}>
                        {Number(g.totalPendingAmount || 0) > 0 ? `${formatINR(g.totalPendingAmount, 0)} due` : "Settled"}
                      </span>
                    </div>
                    <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                      {g.members.length} members &bull; {g.expenses.length} bill{g.expenses.length === 1 ? "" : "s"}
                    </span>
                    <div className="sp-progress-track">
                      <div className="sp-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Group Detail */}
            {selectedGroup && (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div className="fs-card">
                  <div className="dash-section-head" style={{ flexWrap: "wrap" }}>
                    <div>
                      <h2 style={{ fontSize: 22 }}>{selectedGroup.name}</h2>
                      {selectedGroup.description && (
                        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--color-text-muted)" }}>
                          {selectedGroup.description}
                        </p>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={() => setMemberModalOpen(true)}>
                        <UserPlus size={15} /> Add Member
                      </button>
                      <button type="button" className="fs-btn fs-btn-primary fs-btn-sm" onClick={openBillModal}>
                        <Receipt size={15} /> Add Bill
                      </button>
                      <button type="button" className="fs-btn fs-btn-danger fs-btn-sm" onClick={() => handleDeleteGroup(selectedGroup.id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="sp-summary-strip">
                    <div className="sp-summary-box">
                      <span>Total Bill Amount</span>
                      <strong>{formatINR(selectedGroup.totalBillAmount)}</strong>
                    </div>
                    <div className="sp-summary-box">
                      <span>Settled Amount</span>
                      <strong style={{ color: "var(--color-success)" }}>{formatINR(selectedGroup.totalSettledAmount)}</strong>
                    </div>
                    <div className="sp-summary-box">
                      <span>Pending Amount</span>
                      <strong style={{ color: "var(--color-warning)" }}>{formatINR(selectedGroup.totalPendingAmount)}</strong>
                    </div>
                  </div>

                  {Number(selectedGroup.totalBillAmount) > 0 && (
                    <div style={{ marginBottom: 18 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}>
                        <span style={{ color: "var(--color-text-muted)", fontWeight: 600 }}>Settlement Progress</span>
                        <span style={{ fontWeight: 700, color: "var(--color-primary)" }}>
                          {Math.round((Number(selectedGroup.totalSettledAmount) / Number(selectedGroup.totalBillAmount)) * 100)}% settled
                        </span>
                      </div>
                      <div className="sp-progress-track" style={{ height: 10 }}>
                        <div
                          className="sp-progress-fill"
                          style={{
                            width: `${Math.min(100, (Number(selectedGroup.totalSettledAmount) / Number(selectedGroup.totalBillAmount)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Members ({selectedGroup.members.length})</h3>
                  <div className="sp-member-grid">
                    {selectedGroup.members.map((m) => {
                      const badgeCls =
                        m.status === "PENDING" ? "fs-badge-warning" : m.status === "OWED" ? "fs-badge-info" : "fs-badge-success";
                      return (
                        <div key={m.id} className="sp-member-card">
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span className="sp-member-avatar" style={{ background: m.avatarColor || "#6C3BF5" }}>
                              {getInitials(m.name)}
                            </span>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <strong style={{ fontSize: 14, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {m.name}
                              </strong>
                              <span className={`fs-badge ${badgeCls}`} style={{ fontSize: 10, padding: "2px 7px", marginTop: 2 }}>
                                {m.status === "PENDING" ? "Pending" : m.status === "OWED" ? "To Receive" : "Paid"}
                              </span>
                            </div>
                          </div>
                          <div style={{ fontSize: 12.5, display: "flex", flexDirection: "column", gap: 3 }}>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <span style={{ color: "var(--color-text-muted)" }}>Paid</span>
                              <strong>{formatINR(m.totalPaid)}</strong>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <span style={{ color: "var(--color-text-muted)" }}>Share</span>
                              <strong>{formatINR(m.totalOwed)}</strong>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <span style={{ color: "var(--color-text-muted)" }}>Pending</span>
                              <strong style={{ color: Number(m.pendingAmount) > 0 ? "var(--color-warning)" : "var(--color-success)" }}>
                                {formatINR(m.pendingAmount)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Simplified Settlements */}
                {selectedGroup.settlements?.length > 0 && (
                  <div className="fs-card">
                    <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Suggested Settlements</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {selectedGroup.settlements.map((s, idx) => (
                        <div key={idx} className="sp-share-row">
                          <span style={{ fontSize: 14 }}>
                            <strong>{s.fromName}</strong> owes <strong>{s.toName}</strong>
                          </span>
                          <span className="fs-badge fs-badge-warning" style={{ fontSize: 13 }}>
                            {formatINR(s.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bills Breakdown */}
                <div className="fs-card">
                  <div className="dash-section-head">
                    <h2>Bills &amp; Participant Shares</h2>
                    <button type="button" className="fs-btn fs-btn-primary fs-btn-sm" onClick={openBillModal}>
                      + Add Bill
                    </button>
                  </div>
                  {selectedGroup.expenses.length === 0 ? (
                    <p className="empty-state">No bills added to this group yet. Click &ldquo;Add Bill&rdquo; to split your first expense.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {selectedGroup.expenses.map((exp) => {
                        const pct = exp.totalParticipants > 0 ? Math.round((exp.settledCount / exp.totalParticipants) * 100) : 0;
                        return (
                          <div
                            key={exp.id}
                            style={{
                              border: "1px solid var(--color-border)",
                              borderRadius: 16,
                              padding: 16,
                              background: "var(--color-surface-subtle)",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  <strong style={{ fontSize: 16 }}>{exp.description}</strong>
                                  <span className="fs-badge fs-badge-primary" style={{ fontSize: 10.5 }}>
                                    {exp.splitMode}
                                  </span>
                                </div>
                                <span style={{ fontSize: 12.5, color: "var(--color-text-muted)" }}>
                                  Paid by <strong>{exp.paidByName}</strong> &bull; {exp.settledCount}/{exp.totalParticipants} paid ({pct}%) &bull; {formatDateTime(exp.createdAt)}
                                </span>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <strong style={{ fontSize: 20, fontFamily: "var(--font-display)", color: "var(--color-primary)" }}>
                                  {formatINR(exp.amount)}
                                </strong>
                                <button
                                  type="button"
                                  className="fs-icon-btn"
                                  onClick={() => handleDeleteExpense(selectedGroup.id, exp.id)}
                                  title="Delete bill"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>

                            <div className="sp-progress-track" style={{ marginBottom: 12 }}>
                              <div className="sp-progress-fill" style={{ width: `${pct}%` }} />
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {exp.shares.map((s) => (
                                <div key={s.id || s.memberId} className="sp-share-row">
                                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <span className="sp-member-avatar" style={{ width: 32, height: 32, fontSize: 12, background: s.avatarColor || "#6C3BF5" }}>
                                      {getInitials(s.memberName)}
                                    </span>
                                    <div>
                                      <strong style={{ fontSize: 13.5 }}>{s.memberName}</strong>
                                      <div style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>
                                        {s.isPayer ? "Paid full bill" : s.paid ? `Settled ${formatDateTime(s.settledAt)}` : "Owes share"}
                                      </div>
                                    </div>
                                  </div>

                                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                    <strong style={{ fontSize: 14 }}>{formatINR(s.amount)}</strong>
                                    {s.paid ? (
                                      <span className="fs-badge fs-badge-success">
                                        <CheckCircle2 size={13} /> Paid
                                      </span>
                                    ) : (
                                      <>
                                        <span className="fs-badge fs-badge-warning">
                                          <Clock size={12} /> Pending
                                        </span>
                                        <button
                                          type="button"
                                          className="fs-btn fs-btn-primary fs-btn-sm"
                                          onClick={() => handleSettleShare(selectedGroup.id, exp.id, s.id)}
                                        >
                                          Mark Settled
                                        </button>
                                        <button
                                          type="button"
                                          className="fs-btn fs-btn-ghost fs-btn-sm"
                                          onClick={() => handleRemind(selectedGroup.id, exp.id, s.id)}
                                          title="Log split payment reminder"
                                        >
                                          <Bell size={13} /> Remind
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="fs-card">
          <h2 style={{ margin: "0 0 16px", fontSize: 18 }}>Split Payment History</h2>
          {allExpenses.length === 0 ? (
            <p className="empty-state">No split payment history yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {allExpenses.map((e) => (
                <div key={e.id} className="sp-share-row">
                  <div>
                    <strong style={{ fontSize: 14.5 }}>{e.description}</strong>
                    <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                      {e.groupName} &bull; Paid by {e.paidByName} &bull; {e.settledCount}/{e.totalParticipants} settled &bull; {formatDateTime(e.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong style={{ fontSize: 15, display: "block" }}>{formatINR(e.amount)}</strong>
                    <span className={`fs-badge ${Number(e.pendingAmount) > 0 ? "fs-badge-warning" : "fs-badge-success"}`}>
                      {Number(e.pendingAmount) > 0 ? `${formatINR(e.pendingAmount)} pending` : "Fully Settled"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Group Modal */}
      {groupModalOpen && (
        <div className="fs-modal-backdrop" onClick={() => setGroupModalOpen(false)}>
          <div className="fs-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Create Split Group</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setGroupModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateGroup} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="fs-field">
                <label className="fs-label">Group Name</label>
                <input className="fs-input" required placeholder="e.g. Friday Dinner Gang" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              </div>
              <div className="fs-field">
                <label className="fs-label">Description (Optional)</label>
                <input className="fs-input" placeholder="e.g. Dinner bills & weekend outings" value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} />
              </div>
              <div className="fs-field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label className="fs-label">Group Members</label>
                  <button type="button" className="fs-btn fs-btn-secondary fs-btn-sm" onClick={() => setMemberDrafts([...memberDrafts, ""])}>
                    + Add Row
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {memberDrafts.map((m, idx) => (
                    <div key={idx} style={{ display: "flex", gap: 8 }}>
                      <input
                        className="fs-input"
                        placeholder={`Member ${idx + 1} name`}
                        value={m}
                        onChange={(e) => {
                          const next = [...memberDrafts];
                          next[idx] = e.target.value;
                          setMemberDrafts(next);
                        }}
                      />
                      {memberDrafts.length > 2 && (
                        <button type="button" className="fs-icon-btn" onClick={() => setMemberDrafts(memberDrafts.filter((_, i) => i !== idx))}>
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setGroupModalOpen(false)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {memberModalOpen && (
        <div className="fs-modal-backdrop" onClick={() => setMemberModalOpen(false)}>
          <div className="fs-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Add Member</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setMemberModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddMember} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="fs-field">
                <label className="fs-label">Name</label>
                <input className="fs-input" required value={newMember.name} onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} placeholder="Friend's name" />
              </div>
              <div className="fs-field">
                <label className="fs-label">Mobile (Optional)</label>
                <input className="fs-input" value={newMember.mobileNumber} onChange={(e) => setNewMember({ ...newMember, mobileNumber: e.target.value })} placeholder="10-digit mobile" />
              </div>
              <div className="fs-field">
                <label className="fs-label">UPI ID (Optional)</label>
                <input className="fs-input" value={newMember.upiId} onChange={(e) => setNewMember({ ...newMember, upiId: e.target.value })} placeholder="friend@finsync" />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setMemberModalOpen(false)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Bill Modal */}
      {billModalOpen && selectedGroup && (
        <div className="fs-modal-backdrop" onClick={() => setBillModalOpen(false)}>
          <div className="fs-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="fs-modal-header">
              <h3>Add Bill to {selectedGroup.name}</h3>
              <button type="button" className="fs-icon-btn" onClick={() => setBillModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddBill} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="fs-field">
                <label className="fs-label">Bill Description</label>
                <input className="fs-input" required placeholder="e.g. Team Dinner" value={billDesc} onChange={(e) => setBillDesc(e.target.value)} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="fs-field">
                  <label className="fs-label">Total Amount (₹)</label>
                  <input className="fs-input" type="number" step="0.01" min="0.01" required placeholder="2000" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} />
                </div>
                <div className="fs-field">
                  <label className="fs-label">Paid By</label>
                  <select className="fs-select" value={billPaidBy} onChange={(e) => setBillPaidBy(e.target.value)}>
                    {selectedGroup.members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tr-mode-tabs" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 4 }}>
                <button type="button" className={`tr-mode-tab ${splitMode === "EQUAL" ? "active" : ""}`} onClick={() => setSplitMode("EQUAL")}>
                  Split Equally
                </button>
                <button type="button" className={`tr-mode-tab ${splitMode === "CUSTOM" ? "active" : ""}`} onClick={() => setSplitMode("CUSTOM")}>
                  Custom Amounts
                </button>
              </div>

              {splitMode === "EQUAL" ? (
                <div className="fs-field">
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <label className="fs-label">Select Participants ({participantIds.length})</label>
                    <strong style={{ color: "var(--color-primary)" }}>
                      {formatINR(perPersonEqual)} each
                    </strong>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {selectedGroup.members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`sp-participant-chip ${participantIds.includes(m.id) ? "selected" : ""}`}
                        onClick={() => toggleParticipant(m.id)}
                      >
                        {participantIds.includes(m.id) ? "✓" : "+"} {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="fs-field">
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <label className="fs-label">Enter Each Member&apos;s Share</label>
                    <strong style={{ color: Math.abs(customRemaining) <= 0.05 ? "var(--color-success)" : "var(--color-warning)" }}>
                      {Math.abs(customRemaining) <= 0.05 ? "Balanced ✓" : `${formatINR(customRemaining)} remaining`}
                    </strong>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {selectedGroup.members.map((m) => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                        <span style={{ fontWeight: 600, fontSize: 13.5 }}>{m.name}</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="fs-input"
                          style={{ width: 130 }}
                          placeholder="0.00"
                          value={customShares[m.id] || ""}
                          onChange={(e) => setCustomShares({ ...customShares, [m.id]: e.target.value })}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
                <button type="button" className="fs-btn fs-btn-ghost" onClick={() => setBillModalOpen(false)}>Cancel</button>
                <button type="submit" className="fs-btn fs-btn-primary">Save Split Bill</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default Split;
