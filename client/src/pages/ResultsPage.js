import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getAssessment, pollAssessment, getReportURL, overrideAssessment } from "../utils/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const GRADE_COLORS = { HD: "#047857", D: "#065f46", C: "#1d4ed8", P: "#c2410c", F: "#b91c1c" };
const GRADE_BG = { HD: "#ecfdf5", D: "#f0fdf4", C: "#eff6ff", P: "#fff7ed", F: "#fef2f2" };
const GRADES = ["HD", "D", "C", "P", "F"];

const STEPS = [
  "Extracting document text...", "Parsing rubric criteria...",
  "Reading student submission...", "Evaluating against HD/D/C/P/F scale...",
  "Generating per-criterion feedback...", "Identifying strengths...",
  "Suggesting improvements...", "Computing mark totals...", "Formatting results...",
];

function OverridePanel({ criterion, index, onSave, onReset }) {
  const [marks, setMarks] = useState(criterion.override_marks ?? criterion.awarded_marks);
  const [feedback, setFeedback] = useState(criterion.override_feedback ?? criterion.feedback);
  const [grade, setGrade] = useState(criterion.override_grade ?? criterion.awarded_grade);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await onSave(index, { marks: parseFloat(marks), feedback, grade });
    setSaving(false);
  };
  const reset = async () => {
    setSaving(true);
    await onReset(index);
    setSaving(false);
  };

  return (
    <div className="animate-in" style={{ marginTop: 14, padding: 16, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#b45309", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
        ✏️ Override Marks & Feedback
        {criterion.is_overridden && <span style={{ fontSize: 11, background: "#fef3c7", border: "1px solid #fde68a", padding: "2px 8px", borderRadius: 100 }}>Currently overridden</span>}
      </div>
      <div className="form-row form-row-2" style={{ marginBottom: 10 }}>
        <div>
          <label className="input-label">Grade</label>
          <select className="form-input" value={grade} onChange={e => setGrade(e.target.value)}>
            {GRADES.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label className="input-label">Marks (max {criterion.max_marks})</label>
          <input className="form-input" type="number" min="0" max={criterion.max_marks} step="0.5" value={marks} onChange={e => setMarks(e.target.value)} />
        </div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <label className="input-label">Feedback</label>
        <textarea className="form-input" rows={3} style={{ minHeight: 70 }} value={feedback} onChange={e => setFeedback(e.target.value)} />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-sm" style={{ background: "#d97706", color: "white" }} onClick={save} disabled={saving}>
          {saving ? <><div className="spinner" /> Saving...</> : "💾 Apply Override"}
        </button>
        {criterion.is_overridden && (
          <button className="btn btn-secondary btn-sm" onClick={reset} disabled={saving}>↩ Reset to AI</button>
        )}
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stepIdx, setStepIdx] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const [showOverride, setShowOverride] = useState(null);
  const [overrideComment, setOverrideComment] = useState("");
  const [editingComment, setEditingComment] = useState(false);
  const [savingComment, setSavingComment] = useState(false);

  useEffect(() => {
    let stop;
    (async () => {
      try {
        const d = await getAssessment(id);
        setData(d); setOverrideComment(d.overall_comment_override ?? d.overall_comment); setLoading(false);
        if (d.status === "analyzing" || d.status === "pending") {
          stop = pollAssessment(id, u => {
            setData(u);
            if (u.status === "completed" || u.status === "failed") setLoading(false);
          });
        }
      } catch { setLoading(false); setData({ status: "failed", error_message: "Could not load assessment." }); }
    })();
    return () => stop && stop();
  }, [id]);

  useEffect(() => {
    if (data?.status !== "analyzing") return;
    const t = setInterval(() => setStepIdx(i => Math.min(i + 1, STEPS.length)), 1100);
    return () => clearInterval(t);
  }, [data?.status]);

  const handleSaveOverride = async (index, { marks, feedback, grade }) => {
    const updated = await overrideAssessment(id, {
      criterion_overrides: [{ index, marks, feedback, grade }]
    });
    setData(updated); setShowOverride(null);
  };
  const handleResetOverride = async (index) => {
    const updated = await overrideAssessment(id, { criterion_overrides: [{ index, reset: true }] });
    setData(updated); setShowOverride(null);
  };
  const handleSaveComment = async () => {
    setSavingComment(true);
    const updated = await overrideAssessment(id, { overall_comment_override: overrideComment });
    setData(updated); setEditingComment(false); setSavingComment(false);
  };

  if (loading || data?.status === "analyzing" || data?.status === "pending") {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", textAlign: "center", padding: "0 20px" }}>
        <div style={{ fontSize: 48, marginBottom: 14 }}>📝</div>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Assessing Student Work</h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 24 }}>AI is evaluating against your rubric...</p>
        <div style={{ height: 6, background: "#f1f5f9", borderRadius: 3, overflow: "hidden", marginBottom: 24 }}>
          <div style={{ height: "100%", width: `${Math.min(stepIdx * 11, 95)}%`, background: "linear-gradient(90deg, #6366f1, #8b5cf6)", borderRadius: 3, transition: "width .4s ease" }} />
        </div>
        <div style={{ textAlign: "left", background: "white", border: "1px solid var(--border)", borderRadius: 10, padding: 16, minHeight: 140 }}>
          {STEPS.slice(0, stepIdx).map((s, i) => (
            <div key={i} className="animate-in" style={{ fontSize: 12.5, color: "var(--text-muted)", padding: "3px 0", fontFamily: "var(--mono)" }}>
              <span style={{ color: "var(--primary)", marginRight: 8 }}>✓</span>{s}
            </div>
          ))}
          {stepIdx < STEPS.length && <span style={{ color: "var(--primary)", fontSize: 14 }}>▌</span>}
        </div>
      </div>
    );
  }

  if (data?.status === "failed") {
    return (
      <div style={{ maxWidth: 520, margin: "80px auto", textAlign: "center", padding: "0 20px" }}>
        <div style={{ fontSize: 48, marginBottom: 14 }}>❌</div>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Assessment Failed</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 20 }}>{data.error_message}</p>
        <button className="btn btn-primary" onClick={() => navigate("/")}>Try Again</button>
      </div>
    );
  }

  const scores = data?.criterion_scores || [];
  const chartData = scores.map(c => {
    const effectiveMarks = c.is_overridden && c.override_marks !== null ? c.override_marks : c.awarded_marks;
    const effectiveGrade = c.is_overridden && c.override_grade ? c.override_grade : c.awarded_grade;
    return {
      name: c.criterion_name.length > 20 ? c.criterion_name.substring(0, 20) + "…" : c.criterion_name,
      marks: effectiveMarks, max: c.max_marks, grade: effectiveGrade,
    };
  });

  return (
    <>
      <div className="page-header">
        <div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 2 }}>Assessment Results</div>
          <div className="page-title">
            {data.student_name}
            {data.unit_code && <span style={{ fontWeight: 500, fontSize: 15, color: "var(--text-muted)", marginLeft: 8 }}>{data.unit_code}</span>}
          </div>
          <div className="page-subtitle">{data.assessment_title || "Assessment Feedback"}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {data.has_overrides && <span className="badge" style={{ background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a" }}>✏️ Modified</span>}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: GRADE_COLORS[data.overall_grade] || "var(--text)", lineHeight: 1, fontFamily: "var(--mono)" }}>
              {data.total_awarded}<span style={{ fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>/{data.total_marks}</span>
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{data.percentage}%</div>
          </div>
          <span className={`badge badge-${data.overall_grade}`} style={{ fontSize: 17, padding: "8px 16px", fontWeight: 800 }}>{data.overall_grade}</span>
        </div>
      </div>
      <div className="page-body">

        {/* Chart */}
        <div className="card mb-4" style={{ padding: "18px 20px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Marks by Criterion</div>
          <ResponsiveContainer width="100%" height={Math.max(160, scores.length * 42)}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} domain={[0, "dataMax"]} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} width={150} />
              <Tooltip contentStyle={{ background: "white", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                formatter={(val, _, props) => [`${val}/${props.payload.max} (${props.payload.grade})`, "Marks"]} />
              <Bar dataKey="marks" radius={[0, 6, 6, 0]} barSize={22}>
                {chartData.map((entry, i) => <Cell key={i} fill={GRADE_COLORS[entry.grade] || "#6366f1"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Criterion Cards */}
        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>Criterion Feedback</div>
        {scores.map((c, idx) => {
          const effectiveMarks = c.is_overridden && c.override_marks !== null ? c.override_marks : c.awarded_marks;
          const effectiveGrade = c.is_overridden && c.override_grade ? c.override_grade : c.awarded_grade;
          const effectiveFeedback = c.is_overridden && c.override_feedback ? c.override_feedback : c.feedback;
          const pct = c.max_marks > 0 ? Math.round((effectiveMarks / c.max_marks) * 100) : 0;
          const isOpen = expanded === idx;
          const isOverriding = showOverride === idx;
          return (
            <div key={idx} className="card animate-in" style={{ marginBottom: 10, padding: "16px 20px", borderLeft: `4px solid ${GRADE_COLORS[effectiveGrade] || "#6366f1"}`, animationDelay: `${idx * 50}ms` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className={`badge badge-${effectiveGrade}`}>{effectiveGrade}</span>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>{c.criterion_name}</span>
                  {c.is_overridden && <span style={{ fontSize: 11, background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a", padding: "2px 8px", borderRadius: 100, fontWeight: 600 }}>✏️ Overridden</span>}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "var(--mono)", fontSize: 14, fontWeight: 700, color: GRADE_COLORS[effectiveGrade] }}>
                    {effectiveMarks}<span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 400 }}>/{c.max_marks}</span>
                    <span style={{ fontSize: 11, fontWeight: 400, color: "var(--text-muted)", marginLeft: 4 }}>({pct}%)</span>
                  </span>
                  <button
                    className="btn btn-xs"
                    style={{ background: isOverriding ? "#fffbeb" : "var(--bg)", border: "1px solid", borderColor: isOverriding ? "#fde68a" : "var(--border)", color: isOverriding ? "#b45309" : "var(--text-muted)" }}
                    onClick={e => { e.stopPropagation(); setShowOverride(isOverriding ? null : idx); }}
                  >
                    ✏️ Override
                  </button>
                  <button className="btn btn-ghost btn-xs" onClick={() => setExpanded(isOpen ? null : idx)}>
                    {isOpen ? "▲" : "▼"}
                  </button>
                </div>
              </div>
              <div className="grade-bar" style={{ marginBottom: 8 }}>
                <div className="grade-fill" style={{ width: `${pct}%`, background: GRADE_COLORS[effectiveGrade] || "#6366f1" }} />
              </div>
              <div style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.7 }}>{effectiveFeedback}</div>

              {isOverriding && (
                <OverridePanel criterion={c} index={idx} onSave={handleSaveOverride} onReset={handleResetOverride} />
              )}

              {isOpen && !isOverriding && (
                <div className="animate-in" style={{ marginTop: 14 }}>
                  {c.strengths?.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--success)", marginBottom: 6 }}>✅ Strengths</div>
                      {c.strengths.map((s, i) => <div key={i} style={{ fontSize: 13, color: "var(--text-muted)", padding: "2px 0 2px 14px" }}>• {s}</div>)}
                    </div>
                  )}
                  {c.improvements?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--p)", marginBottom: 6 }}>🔧 Areas for Improvement</div>
                      {c.improvements.map((imp, i) => <div key={i} style={{ fontSize: 13, color: "var(--text-muted)", padding: "2px 0 2px 14px" }}>→ {imp}</div>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Overall Comment */}
        <div className="card mt-4 mb-4">
          <div className="flex-between mb-3">
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase" }}>Overall Comment</div>
            <button
              className="btn btn-xs"
              style={{ background: editingComment ? "#fffbeb" : "var(--bg)", border: "1px solid", borderColor: editingComment ? "#fde68a" : "var(--border)", color: editingComment ? "#b45309" : "var(--text-muted)" }}
              onClick={() => { setEditingComment(!editingComment); setOverrideComment(data.overall_comment_override ?? data.overall_comment); }}
            >
              ✏️ {editingComment ? "Cancel" : "Edit"}
            </button>
          </div>
          {editingComment ? (
            <>
              <textarea className="form-input" rows={5} value={overrideComment} onChange={e => setOverrideComment(e.target.value)} />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button className="btn btn-sm" style={{ background: "#d97706", color: "white" }} onClick={handleSaveComment} disabled={savingComment}>
                  {savingComment ? <><div className="spinner" /> Saving...</> : "💾 Save Comment"}
                </button>
                {data.overall_comment_override && (
                  <button className="btn btn-secondary btn-sm" onClick={async () => { setSavingComment(true); const u = await overrideAssessment(id, { overall_comment_override: "" }); setData(u); setOverrideComment(u.overall_comment); setEditingComment(false); setSavingComment(false); }}>
                    ↩ Reset to AI
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13.5, color: "var(--text-2)", lineHeight: 1.8 }}>
              {data.overall_comment_override || data.overall_comment}
              {data.overall_comment_override && <span style={{ marginLeft: 8, fontSize: 11, background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a", padding: "2px 8px", borderRadius: 100, fontWeight: 600 }}>✏️ Edited</span>}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a href={getReportURL(id)} className="btn btn-primary" download style={{ textDecoration: "none" }}>📥 Download Feedback (.docx)</a>
          <button className="btn btn-secondary" onClick={() => navigate("/")}>📝 New Assessment</button>
          <button className="btn btn-secondary" onClick={() => navigate("/history")}>🕐 History</button>
        </div>

        {/* LLM Metadata */}
        <div className="card mt-4" style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, color: "var(--text-muted)", fontFamily: "var(--mono)" }}>
            <span><strong>Model:</strong> {data.llm_model}</span>
            <span><strong>Input:</strong> {data.llm_input_tokens?.toLocaleString()} tokens</span>
            <span><strong>Output:</strong> {data.llm_output_tokens?.toLocaleString()} tokens</span>
            <span><strong>Time:</strong> {(data.processing_time_ms / 1000).toFixed(1)}s</span>
          </div>
        </div>
      </div>
    </>
  );
}
