import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getUnit, addStudent, removeStudent, addGroup, updateGroup, removeGroup } from "../utils/api";

function AddStudentModal({ onClose, onAdded }) {
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!name.trim()) { setError("Name required"); return; }
    setLoading(true);
    try { const u = await onAdded({ name, student_id: studentId, email }); onClose(); }
    catch (e) { setError(e.message); setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box animate-in" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-title">Add Student</div>
        <div className="mb-3">
          <label className="input-label">Full Name *</label>
          <input className="form-input" placeholder="e.g. Jane Smith" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="form-row form-row-2 mb-3">
          <div>
            <label className="input-label">Student ID</label>
            <input className="form-input" placeholder="e.g. S12345678" value={studentId} onChange={e => setStudentId(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Email</label>
            <input className="form-input" type="email" placeholder="email@uni.edu" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
        </div>
        {error && <div className="error-box mb-3">{error}</div>}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading}>
            {loading ? <><div className="spinner" /> Adding...</> : "Add Student"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ManageGroupModal({ unit, group, onClose, onSaved }) {
  const [name, setName] = useState(group?.name || "");
  const [selectedIds, setSelectedIds] = useState(group?.student_ids?.map(id => id.toString()) || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!group;

  const toggle = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const submit = async () => {
    if (!name.trim()) { setError("Group name required"); return; }
    setLoading(true);
    try { await onSaved({ name, student_ids: selectedIds }); onClose(); }
    catch (e) { setError(e.message); setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box animate-in" onClick={e => e.stopPropagation()}>
        <div className="modal-title">{isEdit ? "Edit Group" : "Create Group"}</div>
        <div className="mb-4">
          <label className="input-label">Group Name *</label>
          <input className="form-input" placeholder="e.g. Group A" value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="input-label" style={{ marginBottom: 10 }}>Select Students</label>
          {unit.students?.length === 0 ? (
            <div className="text-sm text-muted">No students in this unit yet.</div>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {unit.students.map(s => (
                <label key={s._id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", border: "1.5px solid", borderColor: selectedIds.includes(s._id.toString()) ? "var(--primary)" : "var(--border)", borderRadius: 8, cursor: "pointer", background: selectedIds.includes(s._id.toString()) ? "var(--primary-light)" : "white" }}>
                  <input type="checkbox" checked={selectedIds.includes(s._id.toString())} onChange={() => toggle(s._id.toString())} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                    {s.student_id && <div className="text-sm text-muted">{s.student_id}</div>}
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>
        {error && <div className="error-box mb-3">{error}</div>}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading}>
            {loading ? <><div className="spinner" /> Saving...</> : (isEdit ? "Save Changes" : "Create Group")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UnitDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [unit, setUnit] = useState(null);
  const [tab, setTab] = useState("students");
  const [modal, setModal] = useState(null); // "addStudent" | "createGroup" | {editGroup}

  useEffect(() => {
    getUnit(id).then(setUnit).catch(() => navigate("/units"));
  }, [id]);

  if (!unit) return <div style={{ padding: 60, textAlign: "center" }}><div className="spinner spinner-dark" style={{ margin: "0 auto" }} /></div>;

  const handleAddStudent = async (data) => {
    const updated = await addStudent(id, data);
    setUnit(updated);
  };
  const handleRemoveStudent = async (studentId) => {
    if (!window.confirm("Remove student?")) return;
    const updated = await removeStudent(id, studentId);
    setUnit(updated);
  };
  const handleCreateGroup = async (data) => {
    const updated = await addGroup(id, data);
    setUnit(updated);
  };
  const handleUpdateGroup = async (groupId, data) => {
    const updated = await updateGroup(id, groupId, data);
    setUnit(updated);
  };
  const handleRemoveGroup = async (groupId) => {
    if (!window.confirm("Remove group?")) return;
    const updated = await removeGroup(id, groupId);
    setUnit(updated);
  };

  const getStudentName = (sid) => unit.students.find(s => s._id.toString() === sid.toString())?.name || "Unknown";

  return (
    <>
      <div className="page-header">
        <div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 2 }}>
            <span style={{ cursor: "pointer" }} onClick={() => navigate("/units")}>Units</span> /
          </div>
          <div className="page-title">{unit.code} — {unit.name}</div>
          <div className="page-subtitle">{unit.semester} {unit.year}{unit.description ? ` · ${unit.description}` : ""}</div>
        </div>
        <div className="flex-center gap-3">
          <div className="flex-center gap-2">
            <span style={{ fontWeight: 700, fontSize: 20 }}>{unit.students?.length || 0}</span>
            <span className="text-sm text-muted">students</span>
          </div>
          <div className="flex-center gap-2">
            <span style={{ fontWeight: 700, fontSize: 20 }}>{unit.groups?.length || 0}</span>
            <span className="text-sm text-muted">groups</span>
          </div>
        </div>
      </div>
      <div className="page-body">
        <div className="tab-bar">
          <div className={`tab-item ${tab === "students" ? "active" : ""}`} onClick={() => setTab("students")}>
            👤 Students ({unit.students?.length || 0})
          </div>
          <div className={`tab-item ${tab === "groups" ? "active" : ""}`} onClick={() => setTab("groups")}>
            👥 Groups ({unit.groups?.length || 0})
          </div>
        </div>

        {tab === "students" && (
          <div>
            <div className="flex-between mb-4">
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>All enrolled students</span>
              <button className="btn btn-primary btn-sm" onClick={() => setModal("addStudent")}>+ Add Student</button>
            </div>
            {unit.students?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👤</div>
                <div className="empty-title">No students yet</div>
                <div className="empty-sub">Add students to this unit to track their assessments.</div>
                <button className="btn btn-primary" onClick={() => setModal("addStudent")}>+ Add Student</button>
              </div>
            ) : (
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Student ID</th><th>Email</th><th>Groups</th><th></th></tr></thead>
                  <tbody>
                    {unit.students.map(s => {
                      const inGroups = unit.groups.filter(g => g.student_ids.some(sid => sid.toString() === s._id.toString()));
                      return (
                        <tr key={s._id}>
                          <td><span style={{ fontWeight: 600 }}>{s.name}</span></td>
                          <td><span className="font-mono" style={{ fontSize: 12 }}>{s.student_id || "—"}</span></td>
                          <td><span className="text-sm text-muted">{s.email || "—"}</span></td>
                          <td>
                            {inGroups.length > 0 ? inGroups.map(g => <span key={g._id} className="chip" style={{ marginRight: 4 }}>{g.name}</span>) : <span className="text-sm text-muted">—</span>}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button className="btn btn-xs btn-danger" onClick={() => handleRemoveStudent(s._id)}>✕</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "groups" && (
          <div>
            <div className="flex-between mb-4">
              <span className="text-sm text-muted">Groups for collaborative assessments</span>
              <button className="btn btn-primary btn-sm" onClick={() => setModal("createGroup")}>+ Create Group</button>
            </div>
            {unit.groups?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👥</div>
                <div className="empty-title">No groups yet</div>
                <div className="empty-sub">Create groups to assess students collaboratively.</div>
                <button className="btn btn-primary" onClick={() => setModal("createGroup")}>+ Create Group</button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {unit.groups.map(g => (
                  <div key={g._id} className="card card-sm animate-in">
                    <div className="flex-between mb-3">
                      <div className="flex-center gap-2">
                        <span style={{ fontSize: 20 }}>👥</span>
                        <span style={{ fontWeight: 700, fontSize: 15 }}>{g.name}</span>
                        <span className="badge badge-neutral">{g.student_ids?.length || 0} members</span>
                      </div>
                      <div className="flex-center gap-2">
                        <button className="btn btn-secondary btn-xs" onClick={() => setModal({ type: "editGroup", group: g })}>Edit</button>
                        <button className="btn btn-xs btn-danger" onClick={() => handleRemoveGroup(g._id)}>✕</button>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {g.student_ids?.length > 0
                        ? g.student_ids.map(sid => <span key={sid} className="chip">👤 {getStudentName(sid)}</span>)
                        : <span className="text-sm text-muted">No members assigned</span>
                      }
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {modal === "addStudent" && (
        <AddStudentModal onClose={() => setModal(null)} onAdded={handleAddStudent} />
      )}
      {modal === "createGroup" && (
        <ManageGroupModal unit={unit} group={null} onClose={() => setModal(null)} onSaved={handleCreateGroup} />
      )}
      {modal?.type === "editGroup" && (
        <ManageGroupModal unit={unit} group={modal.group} onClose={() => setModal(null)} onSaved={(data) => handleUpdateGroup(modal.group._id, data)} />
      )}
    </>
  );
}
