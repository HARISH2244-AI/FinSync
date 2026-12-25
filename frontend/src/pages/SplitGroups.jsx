import { useEffect, useState } from "react";
import { getSplitGroups, deleteSplitGroup } from "../api/split";
import AppShell from "../components/AppShell";
import PageHeader from "../components/PageHeader";
import "./Split.css";

function SplitGroups() {
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");

  const load = () => getSplitGroups().then(setGroups).catch((e) => setError(e.message));

  useEffect(() => { load(); }, []);

  return (
    <AppShell>
      <PageHeader title="Your Splits" subtitle="Groups & settlements" />
      <div className="split-page">
        {error && <p className="auth-error">{error}</p>}

        {groups.length === 0 ? (
          <p className="empty-state">No split groups yet. Create one from the Split Bill screen.</p>
        ) : (
          groups.map((group) => (
            <div key={group.id} className="split-group-card">
              <div className="split-group-header">
                <h3>{group.name}</h3>
                <button onClick={() => deleteSplitGroup(group.id).then(load)} data-cursor-hover>Delete</button>
              </div>

              <p className="split-members">
                Members: {group.members.map((m) => m.name).join(", ")}
              </p>

              {group.expenses.length > 0 && (
                <ul className="split-expense-list">
                  {group.expenses.map((e) => (
                    <li key={e.id}>
                      <span>{e.description}</span>
                      <span>₹{Number(e.amount).toFixed(2)} by {e.paidByName}</span>
                    </li>
                  ))}
                </ul>
              )}

              {group.settlements.length > 0 && (
                <div className="split-settlements">
                  <p className="split-settlements-title">Who owes whom</p>
                  {group.settlements.map((s, idx) => (
                    <p key={idx} className="split-settlement-row">
                      <strong>{s.fromName}</strong> owes <strong>{s.toName}</strong> ₹{Number(s.amount).toFixed(2)}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}

export default SplitGroups;