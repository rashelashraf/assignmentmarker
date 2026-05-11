import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { submitAssessment, listRubrics, listUnits } from "../utils/api";

function FileDropzone({ label, hint, file, onFile, onClear }) {
  const onDrop = useCallback((files) => { if (files[0]) onFile(files[0]); }, [onFile]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"], "application/msword": [".doc"], "text/plain": [".txt"] },
    maxFiles: 1, maxSize: 15 * 1024 * 1024,
  });
  if (file) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", border: "1.5px solid var(--success)", borderRadius: 8, background: "var(--success-bg)" }}>
      <span style={{ fontSize: 20 }}>✅</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{file.name}</div>
        <div className="text-sm text-muted">{(file.size / 1024).toFixed(0)} KB</div>
      </div>
      <button className="btn btn-ghost btn-xs" onClick={onClear}>✕</button>
    </div>
  );
  return (
    <div {...getRootProps()} className={`dropzone ${isDragActive ? "active" : ""}`} style={{ padding: "20px 16px" }}>
      <input {...getInputProps()} />
      <div style={{ fontSize: 22, marginBottom: 4 }}>📄</div>
      <div style={{ fontWeight: 600, fontSize: 12.5, color: "var(--text)" }}>{label}</div>
      <div className="text-sm text-muted">{hint}</div>
    </div>
  );
}

export default function AssessPage() {
  const navigate = useNavigate();

  // Data
  const [rubrics, setRubrics] = useState([]);
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState(null);

  // Rubric
  const [rubricSource, setRubricSource] = useState("library"); // library | upload | paste
  const [selectedRubricId, setSelectedRubricId] = useState("");
  const [rubricFile, setRubricFile] = useState(null);
  const [rubricText, setRubricText] = useState("");

  // Submittee
  const [submitteeType, setSubmitteeType] = useState("individual"); // individual | group
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [manualName, setManualName] = useState("");
  const [unitSource, setUnitSource] = useState("unit"); // unit | manual

  // Answer
  const [answerFile, setAnswerFile] = useState(null);
  const [answerText, setAnswerText] = useState("");

  // Meta
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [totalMarks, setTotalMarks] = useState("20");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listRubrics().then(setRubrics).catch(() => {});
    listUnits().then(setUnits).catch(() => {});
  }, []);

  const unitObj = units.find(u => u._id === selectedUnit);

  const handleSubmit = async () => {
    setError("");
    if (!rubricFile && !rubricText.trim() && !selectedRubricId) {
      setError("Please provide a rubric."); return;
    }
    if (!answerFile && !answerText.trim()) {
      setError("Please provide the student's answer."); return;
    }
    setLoading(true);
    try {
      const fd = new FormData();

      // Rubric
      if (rubricSource === "library" && selectedRubricId) {
        fd.append("rubric_id", selectedRubricId);
      } else if (rubricSource === "upload" && rubricFile) {
        fd.append("rubric", rubricFile);
      } else {
        fd.append("rubricText", rubricText);
      }

      // Answer
      if (answerFile) fd.append("answer", answerFile);
      else fd.append("answerText", answerText);

      // Metadata
      fd.append("assessment_title", assessmentTitle);
      fd.append("total_marks", totalMarks || "20");
      fd.append("submittee_type", submitteeType);

      if (unitSource === "unit" && unitObj) {
        fd.append("unit_id", unitObj._id);
        fd.append("unit_name", unitObj.name);
        fd.append("unit_code", unitObj.code);
        if (submitteeType === "individual" && selectedStudentId) {
          const student = unitObj.students.find(s => s._id === selectedStudentId);
          fd.append("student_name", student?.name || "Student");
          fd.append("student_id_ref", selectedStudentId);
        } else if (submitteeType === "group" && selectedGroupId) {
          const group = unitObj.groups.find(g => g._id === selectedGroupId);
          fd.append("group_id", selectedGroupId);
          fd.append("group_name", group?.name || "Group");
          fd.append("student_name", group?.name || "Group");
        }
      } else {
        fd.append("student_name", manualName || "Student");
      }

      const result = await submitAssessment(fd);
      navigate(`/results/${result.assessmentId}`);
    } catch (err) {
      setError(err.message || "Submission failed");
      setLoading(false);
    }
  };

  const selectedRubric = rubrics.find(r => r._id === selectedRubricId);

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">New Assessment</div>
          <div className="page-subtitle">AI-powered rubric marking</div>
        </div>
        <div style={{ display: "flex", gap: 8, fontSize: 12, color: "var(--text-muted)", fontFamily: "var(--mono)" }}>
          {["Rubric", "Student Answer", "LLM Analysis", "Marked Results"].map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && <span style={{ opacity: .35 }}>→</span>}
              <span style={{ color: i === 0 ? "var(--primary)" : "inherit" }}>{s}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="page-body">

        {/* ── SECTION 1: Assessment Details ── */}
        <div className="card mb-4">
          <div className="card-title">📌 Assessment Details</div>
          <div className="form-row form-row-2">
            <div>
              <label className="input-label">Assessment Title</label>
              <input className="form-input" placeholder="e.g. Assignment 2 — Network Design" value={assessmentTitle} onChange={e => setAssessmentTitle(e.target.value)} />
            </div>
            <div>
              <label className="input-label">Total Marks</label>
              <input className="form-input" type="number" min="1" max="500" value={totalMarks} onChange={e => setTotalMarks(e.target.value)} />
            </div>
          </div>
        </div>

        {/* ── SECTION 2: Rubric ── */}
        <div className="card mb-4">
          <div className="flex-between mb-4">
            <div className="card-title" style={{ margin: 0 }}>📋 Rubric</div>
            <div className="pill-toggle">
              <div className={`pill-option ${rubricSource === "library" ? "active" : ""}`} onClick={() => setRubricSource("library")}>📚 Library</div>
              <div className={`pill-option ${rubricSource === "upload" ? "active" : ""}`} onClick={() => setRubricSource("upload")}>📤 Upload</div>
              <div className={`pill-option ${rubricSource === "paste" ? "active" : ""}`} onClick={() => setRubricSource("paste")}>✏️ Paste</div>
            </div>
          </div>

          {rubricSource === "library" && (
            <div>
              <select className="form-input" value={selectedRubricId} onChange={e => {
                setSelectedRubricId(e.target.value);
                const r = rubrics.find(x => x._id === e.target.value);
                if (r?.total_marks) setTotalMarks(r.total_marks.toString());
              }}>
                <option value="">— Select a saved rubric —</option>
                {rubrics.map(r => <option key={r._id} value={r._id}>{r.name}{r.unit_code ? ` (${r.unit_code})` : ""}</option>)}
              </select>
              {rubrics.length === 0 && <div className="info-box mt-3">No rubrics saved yet. <a href="/rubrics" style={{ color: "var(--primary)", fontWeight: 600 }}>Create one in Rubric Library →</a></div>}
              {selectedRubric && (
                <div className="success-box mt-3">
                  ✅ <strong>{selectedRubric.name}</strong> — {selectedRubric.criteria?.length || 0} criteria, {selectedRubric.total_marks} marks
                </div>
              )}
            </div>
          )}

          {rubricSource === "upload" && (
            <FileDropzone label="Upload Rubric" hint=".pdf, .docx, or .txt" file={rubricFile} onFile={setRubricFile} onClear={() => setRubricFile(null)} />
          )}

          {rubricSource === "paste" && (
            <div>
              <label className="input-label">Paste Rubric Text</label>
              <textarea className="form-input" rows={8} placeholder={"Criterion 1 (10 marks): HD — outstanding... D — very good...\nCriterion 2 (10 marks): ..."} value={rubricText} onChange={e => setRubricText(e.target.value)} />
            </div>
          )}
        </div>

        {/* ── SECTION 3: Submittee ── */}
        <div className="card mb-4">
          <div className="flex-between mb-4">
            <div className="card-title" style={{ margin: 0 }}>👤 Student / Group</div>
            <div className="pill-toggle">
              <div className={`pill-option ${unitSource === "unit" ? "active" : ""}`} onClick={() => setUnitSource("unit")}>🏫 From Unit</div>
              <div className={`pill-option ${unitSource === "manual" ? "active" : ""}`} onClick={() => setUnitSource("manual")}>✏️ Manual</div>
            </div>
          </div>

          {unitSource === "unit" ? (
            <div>
              <div className="mb-3">
                <label className="input-label">Unit</label>
                <select className="form-input" value={selectedUnit || ""} onChange={e => { setSelectedUnit(e.target.value); setSelectedStudentId(""); setSelectedGroupId(""); }}>
                  <option value="">— Select a unit —</option>
                  {units.map(u => <option key={u._id} value={u._id}>{u.code} — {u.name}</option>)}
                </select>
              </div>
              {unitObj && (
                <>
                  <div className="pill-toggle mb-3">
                    <div className={`pill-option ${submitteeType === "individual" ? "active" : ""}`} onClick={() => setSubmitteeType("individual")}>Individual</div>
                    <div className={`pill-option ${submitteeType === "group" ? "active" : ""}`} onClick={() => setSubmitteeType("group")}>Group</div>
                  </div>
                  {submitteeType === "individual" && (
                    <select className="form-input" value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
                      <option value="">— Select student —</option>
                      {unitObj.students?.map(s => <option key={s._id} value={s._id}>{s.name}{s.student_id ? ` (${s.student_id})` : ""}</option>)}
                    </select>
                  )}
                  {submitteeType === "group" && (
                    <select className="form-input" value={selectedGroupId} onChange={e => setSelectedGroupId(e.target.value)}>
                      <option value="">— Select group —</option>
                      {unitObj.groups?.map(g => <option key={g._id} value={g._id}>{g.name} ({g.student_ids?.length || 0} members)</option>)}
                    </select>
                  )}
                </>
              )}
              {units.length === 0 && <div className="info-box">No units yet. <a href="/units" style={{ color: "var(--primary)", fontWeight: 600 }}>Create one →</a></div>}
            </div>
          ) : (
            <div>
              <label className="input-label">Student / Group Name</label>
              <input className="form-input" placeholder="e.g. John Smith or Group A" value={manualName} onChange={e => setManualName(e.target.value)} />
            </div>
          )}
        </div>

        {/* ── SECTION 4: Answer ── */}
        <div className="card mb-4">
          <div className="card-title">📄 Student Answer</div>
          <FileDropzone label="Upload Student Submission" hint=".pdf, .docx, or .txt" file={answerFile} onFile={setAnswerFile} onClear={() => setAnswerFile(null)} />
          {!answerFile && (
            <>
              <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-muted)", margin: "12px 0", letterSpacing: 1 }}>— OR PASTE TEXT —</div>
              <textarea className="form-input" rows={6} placeholder="Paste the student's submission here..." value={answerText} onChange={e => setAnswerText(e.target.value)} />
            </>
          )}
        </div>

        {error && <div className="error-box mb-4">⚠️ {error}</div>}

        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner" /> Submitting...</> : <>⚡ Generate Feedback</>}
          </button>
        </div>

        {/* Grade Scale Reference */}
        <div className="card mt-4" style={{ padding: "14px 18px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>Grade Scale</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {[["HD","High Distinction","85–100%"],["D","Distinction","75–84%"],["C","Credit","65–74%"],["P","Pass","50–64%"],["F","Fail","0–49%"]].map(([g, label, range]) => (
              <div key={g} className="flex-center gap-2" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                <span className={`badge badge-${g}`}>{g}</span> {label} <span className="font-mono">({range})</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
