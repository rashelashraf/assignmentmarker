import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { listAssessments, deleteAssessment } from "../utils/api";

const GRADE_COLORS = { HD: "#047857", D: "#065f46", C: "#1d4ed8", P: "#c2410c", F: "#b91c1c" };

export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    listAssessments().then(setItems).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this assessment?")) return;
    await deleteAssessment(id);
    setItems(prev => prev.filter(i => i._id !== id));
  };

  const filtered = items.filter(i =>
    search === "" ||
    i.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    i.unit_name?.toLowerCase().includes(search.toLowerCase()) ||
    i.unit_code?.toLowerCase().includes(search.toLowerCase()) ||
    i.assessment_title?.toLowerCase().includes(search.toLowerCase())
  );

  const completed = items.filter(i => i.status === "completed");
  const avgPct = completed.length > 0 ? Math.round(completed.reduce((s, i) => s + i.percentage, 0) / completed.length) : 0;
  const gradeDist = GRADE_COLORS && Object.fromEntries(["HD","D","C","P","F"].map(g => [g, completed.filter(i => i.overall_grade === g).length]));

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Assessment History</div>
          <div className="page-subtitle">{items.length} total assessment{items.length !== 1 ? "s" : ""}</div>
        </div>
        <input className="form-input" placeholder="🔍 Search by student, unit..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      <div className="page-body">

        {completed.length > 0 && (
          <div className="stat-grid mb-4">
            <div className="stat-card">
              <div className="stat-label">Total</div>
              <div className="stat-value">{items.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Score</div>
              <div className="stat-value">{avgPct}%</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pass Rate</div>
              <div className="stat-value">{Math.round((completed.filter(i => i.percentage >= 50).length / completed.length) * 100)}%</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Grade Dist.</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                {["HD","D","C","P","F"].filter(g => gradeDist[g] > 0).map(g => (
                  <span key={g} className={`badge badge-${g}`}>{g}:{gradeDist[g]}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: "center", padding: 60 }}><div className="spinner spinner-dark" style={{ margin: "0 auto" }} /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📂</div>
            <div className="empty-title">{search ? "No results found" : "No assessments yet"}</div>
            <div className="empty-sub">{search ? "Try a different search." : "Submit your first assessment to get started."}</div>
            {!search && <button className="btn btn-primary" onClick={() => navigate("/")}>⚡ Start Assessing</button>}
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student / Group</th>
                  <th>Unit</th>
                  <th>Assessment</th>
                  <th>Grade</th>
                  <th>Score</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr
                    key={item._id}
                    style={{ cursor: item.status === "completed" ? "pointer" : "default" }}
                    onClick={() => item.status === "completed" && navigate(`/results/${item._id}`)}
                  >
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.student_name || "Student"}</div>
                      {item.submittee_type === "group" && <div className="text-sm text-muted">Group</div>}
                      {item.has_overrides && <span style={{ fontSize: 10, background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a", padding: "1px 6px", borderRadius: 100, fontWeight: 600 }}>✏️ Modified</span>}
                    </td>
                    <td><span className="text-sm text-muted">{item.unit_code || item.unit_name || "—"}</span></td>
                    <td><span className="text-sm" style={{ color: "var(--text-2)" }}>{item.assessment_title || "—"}</span></td>
                    <td>
                      {item.status === "completed" && item.overall_grade && <span className={`badge badge-${item.overall_grade}`}>{item.overall_grade}</span>}
                      {item.status === "analyzing" && <span className="badge badge-info">Analyzing...</span>}
                      {item.status === "failed" && <span className="badge badge-F">Failed</span>}
                    </td>
                    <td>
                      {item.status === "completed" && (
                        <span style={{ fontFamily: "var(--mono)", fontSize: 13, fontWeight: 700, color: GRADE_COLORS[item.overall_grade] }}>
                          {item.total_awarded}/{item.total_marks}
                          <span style={{ fontWeight: 400, color: "var(--text-muted)", fontSize: 11, marginLeft: 4 }}>({item.percentage}%)</span>
                        </span>
                      )}
                    </td>
                    <td><span className="text-sm text-muted">{new Date(item.createdAt).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}</span></td>
                    <td>
                      <button className="btn btn-xs btn-danger" onClick={e => handleDelete(item._id, e)}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
