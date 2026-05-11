import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { listUnits, createUnit, deleteUnit } from "../utils/api";

function CreateUnitModal({ onClose, onCreated }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [semester, setSemester] = useState("");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!code.trim() || !name.trim()) { setError("Code and name are required."); return; }
    setError(""); setLoading(true);
    try {
      const unit = await createUnit({ code, name, description, semester, year });
      onCreated(unit);
      onClose();
    } catch (e) {
      setError(e.message); setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box animate-in" onClick={e => e.stopPropagation()}>
        <div className="modal-title">Create New Unit</div>
        <div className="form-row form-row-2 mb-3">
          <div>
            <label className="input-label">Unit Code *</label>
            <input className="form-input" placeholder="e.g. ICT301" value={code} onChange={e => setCode(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Unit Name *</label>
            <input className="form-input" placeholder="e.g. Advanced Networks" value={name} onChange={e => setName(e.target.value)} />
          </div>
        </div>
        <div className="form-row form-row-2 mb-3">
          <div>
            <label className="input-label">Semester</label>
            <select className="form-input" value={semester} onChange={e => setSemester(e.target.value)}>
              <option value="">— Select —</option>
              <option>Semester 1</option><option>Semester 2</option>
              <option>Trimester 1</option><option>Trimester 2</option><option>Trimester 3</option>
              <option>Summer</option>
            </select>
          </div>
          <div>
            <label className="input-label">Year</label>
            <input className="form-input" placeholder="e.g. 2025" value={year} onChange={e => setYear(e.target.value)} />
          </div>
        </div>
        <div className="mb-3">
          <label className="input-label">Description</label>
          <input className="form-input" placeholder="Optional description" value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        {error && <div className="error-box mb-3">{error}</div>}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner" /> Creating...</> : "Create Unit"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UnitsPage() {
  const navigate = useNavigate();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    listUnits().then(setUnits).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this unit and all its students/groups?")) return;
    await deleteUnit(id);
    setUnits(u => u.filter(x => x._id !== id));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Units & Students</div>
          <div className="page-subtitle">Manage units, students, and groups</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Unit</button>
      </div>
      <div className="page-body">
        {loading ? (
          <div style={{ textAlign: "center", padding: 60 }}><div className="spinner spinner-dark" style={{ margin: "0 auto" }} /></div>
        ) : units.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏫</div>
            <div className="empty-title">No units yet</div>
            <div className="empty-sub">Create a unit to start adding students and groups.</div>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Unit</button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {units.map(u => (
              <div
                key={u._id}
                className="card card-sm animate-in"
                style={{ display: "flex", alignItems: "center", gap: 16, cursor: "pointer" }}
                onClick={() => navigate(`/units/${u._id}`)}
              >
                <div style={{ width: 44, height: 44, borderRadius: 11, background: "#ede9fe", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>🏫</div>
                <div style={{ flex: 1 }}>
                  <div className="flex-center gap-2">
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{u.code}</span>
                    <span style={{ fontSize: 14, color: "var(--text-2)" }}>{u.name}</span>
                    {u.semester && <span className="badge badge-neutral">{u.semester} {u.year}</span>}
                  </div>
                  <div className="text-sm text-muted" style={{ marginTop: 3 }}>
                    <span>{u.students?.length || 0} students</span>
                    {u.groups?.length > 0 && <span> · {u.groups.length} groups</span>}
                    {u.description && <span> · {u.description}</span>}
                  </div>
                </div>
                <div className="flex-center gap-2">
                  <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); navigate(`/units/${u._id}`); }}>Manage →</button>
                  <button className="btn btn-xs btn-danger" onClick={e => handleDelete(u._id, e)}>🗑</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showCreate && (
        <CreateUnitModal
          onClose={() => setShowCreate(false)}
          onCreated={u => setUnits(prev => [u, ...prev])}
        />
      )}
    </>
  );
}
