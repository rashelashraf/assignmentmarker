import React, { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { listRubrics, createRubric, deleteRubric } from "../utils/api";

const EMPTY_CRITERION = { name: "", max_marks: 5, hd_descriptor: "", d_descriptor: "", c_descriptor: "", p_descriptor: "", f_descriptor: "" };

function CriterionEditor({ criteria, onChange }) {
  const add = () => onChange([...criteria, { ...EMPTY_CRITERION }]);
  const remove = (i) => onChange(criteria.filter((_, idx) => idx !== i));
  const update = (i, field, val) => {
    const copy = [...criteria];
    copy[i] = { ...copy[i], [field]: val };
    onChange(copy);
  };
  return (
    <div>
      {criteria.map((c, i) => (
        <div key={i} className="card card-sm animate-in" style={{ marginBottom: 12, borderLeft: "3px solid var(--primary)" }}>
          <div className="flex-between mb-3">
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)" }}>CRITERION {i + 1}</span>
            <button className="btn btn-xs btn-danger" onClick={() => remove(i)}>✕ Remove</button>
          </div>
          <div className="form-row form-row-2 mb-3">
            <div>
              <label className="input-label">Criterion Name *</label>
              <input className="form-input" placeholder="e.g. Problem Analysis" value={c.name} onChange={e => update(i, "name", e.target.value)} />
            </div>
            <div>
              <label className="input-label">Max Marks</label>
              <input className="form-input" type="number" min="0" max="200" value={c.max_marks} onChange={e => update(i, "max_marks", parseFloat(e.target.value) || 0)} />
            </div>
          </div>
          {[["hd_descriptor","HD — High Distinction","var(--hd)"], ["d_descriptor","D — Distinction","var(--d)"], ["c_descriptor","C — Credit","var(--c)"], ["p_descriptor","P — Pass","var(--p)"], ["f_descriptor","F — Fail","var(--f)"]].map(([field, label, color]) => (
            <div key={field} style={{ marginBottom: 8 }}>
              <label className="input-label" style={{ color }}>{label}</label>
              <textarea className="form-input" rows={2} style={{ minHeight: 56 }} placeholder={`Describe ${label} performance...`} value={c[field]} onChange={e => update(i, field, e.target.value)} />
            </div>
          ))}
        </div>
      ))}
      <button className="btn btn-secondary" onClick={add} style={{ width: "100%" }}>+ Add Criterion</button>
    </div>
  );
}

function CreateRubricModal({ onClose, onCreated }) {
  const [mode, setMode] = useState("manual"); // "manual" | "upload"
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [totalMarks, setTotalMarks] = useState("20");
  const [criteria, setCriteria] = useState([{ ...EMPTY_CRITERION }]);
  const [rawText, setRawText] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onDrop = useCallback((files) => { if (files[0]) setFile(files[0]); }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"], "text/plain": [".txt"] },
    maxFiles: 1,
  });

  const handleSubmit = async () => {
    if (!name.trim()) { setError("Rubric name is required."); return; }
    setError(""); setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("description", description);
      fd.append("unit_code", unitCode);
      fd.append("total_marks", totalMarks);
      fd.append("source", mode);
      if (mode === "upload" && file) {
        fd.append("rubric", file);
      } else {
        fd.append("raw_text", rawText);
        fd.append("criteria", JSON.stringify(criteria));
      }
      const rubric = await createRubric(fd);
      onCreated(rubric);
      onClose();
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box animate-in" onClick={e => e.stopPropagation()} style={{ maxWidth: mode === "manual" ? 720 : 520 }}>
        <div className="modal-title">Create New Rubric</div>

        <div className="form-row form-row-2 mb-4">
          <div>
            <label className="input-label">Rubric Name *</label>
            <input className="form-input" placeholder="e.g. ICT301 Assessment 2 Rubric" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Unit Code</label>
            <input className="form-input" placeholder="e.g. ICT301" value={unitCode} onChange={e => setUnitCode(e.target.value)} />
          </div>
        </div>
        <div className="mb-4">
          <label className="input-label">Description</label>
          <input className="form-input" placeholder="Optional description" value={description} onChange={e => setDescription(e.target.value)} />
        </div>

        <div className="flex-between mb-4">
          <span style={{ fontSize: 13, fontWeight: 600 }}>Rubric Input Method</span>
          <div className="pill-toggle">
            <div className={`pill-option ${mode === "manual" ? "active" : ""}`} onClick={() => setMode("manual")}>✏️ Manual Builder</div>
            <div className={`pill-option ${mode === "upload" ? "active" : ""}`} onClick={() => setMode("upload")}>📤 Upload File</div>
            <div className={`pill-option ${mode === "paste" ? "active" : ""}`} onClick={() => setMode("paste")}>📝 Paste Text</div>
          </div>
        </div>

        {mode === "manual" && (
          <div>
            <div className="flex-between mb-3">
              <label className="input-label" style={{ margin: 0 }}>Total Marks</label>
              <input className="form-input" type="number" min="1" value={totalMarks} onChange={e => setTotalMarks(e.target.value)} style={{ width: 100 }} />
            </div>
            <CriterionEditor criteria={criteria} onChange={setCriteria} />
          </div>
        )}

        {mode === "upload" && (
          <div {...getRootProps()} className={`dropzone ${isDragActive ? "active" : ""} ${file ? "has-file" : ""}`}>
            <input {...getInputProps()} />
            <div style={{ fontSize: 28, marginBottom: 8 }}>{file ? "✅" : "📄"}</div>
            <div style={{ fontWeight: 600, fontSize: 13 }}>{file ? file.name : "Drop rubric file here"}</div>
            <div className="text-sm text-muted" style={{ marginTop: 4 }}>.pdf, .docx, or .txt</div>
          </div>
        )}

        {mode === "paste" && (
          <div>
            <label className="input-label">Rubric Text</label>
            <textarea className="form-input" rows={10} placeholder="Paste your rubric text here..." value={rawText} onChange={e => setRawText(e.target.value)} />
          </div>
        )}

        {error && <div className="error-box mt-4">{error}</div>}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner" /> Saving...</> : "💾 Save Rubric"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RubricsPage() {
  const [rubrics, setRubrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    listRubrics().then(setRubrics).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this rubric?")) return;
    await deleteRubric(id);
    setRubrics(r => r.filter(x => x._id !== id));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Rubric Library</div>
          <div className="page-subtitle">Create and manage assessment rubrics</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Rubric</button>
      </div>
      <div className="page-body">
        {loading ? (
          <div style={{ textAlign: "center", padding: 60 }}>
            <div className="spinner spinner-dark" style={{ margin: "0 auto" }} />
          </div>
        ) : rubrics.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No rubrics yet</div>
            <div className="empty-sub">Create your first rubric to start assessing students.</div>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Rubric</button>
          </div>
        ) : (
          <div>
            <div style={{ display: "grid", gap: 12 }}>
              {rubrics.map(r => (
                <div key={r._id} className="card card-sm animate-in" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--primary-light)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>📋</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="flex-center gap-2">
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{r.name}</span>
                      {r.unit_code && <span className="badge badge-info">{r.unit_code}</span>}
                      <span className="badge badge-neutral">{r.source}</span>
                    </div>
                    <div className="text-sm text-muted" style={{ marginTop: 2 }}>
                      {r.criteria?.length > 0 && <span>{r.criteria.length} criteria · </span>}
                      <span>{r.total_marks} marks total</span>
                      {r.times_used > 0 && <span> · Used {r.times_used}×</span>}
                      {r.description && <span> · {r.description}</span>}
                    </div>
                  </div>
                  <div className="flex-center gap-2">
                    <span className="text-sm text-muted">{new Date(r.createdAt).toLocaleDateString()}</span>
                    <button className="btn btn-xs btn-danger" onClick={e => handleDelete(r._id, e)}>🗑</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <CreateRubricModal
          onClose={() => setShowCreate(false)}
          onCreated={r => setRubrics(prev => [r, ...prev])}
        />
      )}
    </>
  );
}
