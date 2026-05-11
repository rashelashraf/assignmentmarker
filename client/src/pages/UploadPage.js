import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { submitAssessment } from "../utils/api";

function FileDropzone({ label, hint, file, onFile }) {
  const onDrop = useCallback((files) => { if (files[0]) onFile(files[0]); }, [onFile]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/msword": [".doc"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    maxSize: 15 * 1024 * 1024,
  });

  return (
    <div
      {...getRootProps()}
      className={`dropzone ${isDragActive ? "active" : ""} ${file ? "has-file" : ""}`}
    >
      <input {...getInputProps()} />
      <div style={{ fontSize: 28, marginBottom: 6, opacity: .6 }}>{file ? "✅" : "📄"}</div>
      <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{hint}</div>
      {file && (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6, marginTop: 10,
          background: "white", border: "1px solid var(--border)", borderRadius: 6,
          padding: "5px 12px", fontSize: 13, fontWeight: 500, color: "var(--text)",
        }}>
          📎 {file.name}
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            ({(file.size / 1024).toFixed(0)} KB)
          </span>
        </div>
      )}
    </div>
  );
}

export default function UploadPage() {
  const navigate = useNavigate();
  const [rubricFile, setRubricFile] = useState(null);
  const [answerFile, setAnswerFile] = useState(null);
  const [rubricText, setRubricText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [studentName, setStudentName] = useState("");
  const [unitName, setUnitName] = useState("");
  const [assessmentTitle, setAssessmentTitle] = useState("");
  const [totalMarks, setTotalMarks] = useState("20");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!rubricFile && !rubricText.trim()) {
      setError("Please upload a rubric file or paste rubric text."); return;
    }
    if (!answerFile && !answerText.trim()) {
      setError("Please upload the student's answer or paste it."); return;
    }
    setError(""); setLoading(true);

    try {
      const fd = new FormData();
      if (rubricFile) fd.append("rubric", rubricFile);
      else fd.append("rubricText", rubricText);
      if (answerFile) fd.append("answer", answerFile);
      else fd.append("answerText", answerText);
      fd.append("student_name", studentName || "Student");
      fd.append("unit_name", unitName);
      fd.append("assessment_title", assessmentTitle);
      fd.append("total_marks", totalMarks || "20");

      const result = await submitAssessment(fd);
      navigate(`/results/${result.assessmentId}`);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Submission failed");
      setLoading(false);
    }
  };

  return (
    <div className="animate-in">
      {/* Pipeline */}
      <div className="card" style={{ padding: "12px 18px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)", flexWrap: "wrap", fontFamily: "var(--font-mono)" }}>
          <span style={{ color: "var(--primary)", fontWeight: 600 }}>① Upload Rubric & Answer</span>
          <span style={{ opacity: .35 }}>→</span>
          <span>② LLM Assessment</span>
          <span style={{ opacity: .35 }}>→</span>
          <span>③ JSON Parsing</span>
          <span style={{ opacity: .35 }}>→</span>
          <span>④ Mark Totalling</span>
          <span style={{ opacity: .35 }}>→</span>
          <span>⑤ Feedback Report</span>
        </div>
      </div>

      {/* Metadata */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: "var(--text)" }}>Assessment Details</div>
        <div className="two-col">
          <div>
            <label className="input-label">Student Name</label>
            <input className="text-input" placeholder="e.g. John Smith" value={studentName} onChange={e => setStudentName(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Unit / Subject Name</label>
            <input className="text-input" placeholder="e.g. ICT301 Advanced Networks" value={unitName} onChange={e => setUnitName(e.target.value)} />
          </div>
        </div>
        <div className="two-col" style={{ marginTop: 12 }}>
          <div>
            <label className="input-label">Assessment Title</label>
            <input className="text-input" placeholder="e.g. Assessment 2 — Network Design" value={assessmentTitle} onChange={e => setAssessmentTitle(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Total Marks</label>
            <input className="text-input" type="number" min="1" max="200" value={totalMarks} onChange={e => setTotalMarks(e.target.value)} style={{ maxWidth: 120 }} />
          </div>
        </div>
      </div>

      {/* File Uploads */}
      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>📋 Rubric</div>
          <FileDropzone
            label="Upload Rubric"
            hint=".pdf, .docx, or .txt — with criteria rows and HD/D/C/P/F columns"
            file={rubricFile}
            onFile={setRubricFile}
          />
          {!rubricFile && (
            <>
              <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-muted)", margin: "10px 0", letterSpacing: 1 }}>OR PASTE</div>
              <textarea
                className="text-input"
                placeholder={"Criterion 1 (5 marks): HD — demonstrates outstanding... D — demonstrates very good...\nCriterion 2 (5 marks): ..."}
                value={rubricText}
                onChange={e => setRubricText(e.target.value)}
              />
            </>
          )}
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>📄 Student Answer</div>
          <FileDropzone
            label="Upload Student Submission"
            hint=".pdf, .docx, or .txt — the student's work to assess"
            file={answerFile}
            onFile={setAnswerFile}
          />
          {!answerFile && (
            <>
              <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-muted)", margin: "10px 0", letterSpacing: 1 }}>OR PASTE</div>
              <textarea
                className="text-input"
                placeholder="Paste the student's submission text here..."
                value={answerText}
                onChange={e => setAnswerText(e.target.value)}
              />
            </>
          )}
        </div>
      </div>

      {error && <div className="error-box animate-in" style={{ marginBottom: 14 }}>⚠️ {error}</div>}

      <div style={{ display: "flex", gap: 10 }}>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmit} disabled={loading}>
          {loading ? <><div className="spinner" /> Submitting...</> : <>⚡ Generate Feedback</>}
        </button>
        {(rubricFile || answerFile || rubricText || answerText) && (
          <button className="btn btn-secondary" onClick={() => { setRubricFile(null); setAnswerFile(null); setRubricText(""); setAnswerText(""); setError(""); }}>
            Clear
          </button>
        )}
      </div>

      {/* Grade Scale Reference */}
      <div className="card" style={{ marginTop: 20, padding: "16px 20px" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>Grade Scale</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { g: "HD", label: "High Distinction", range: "85-100%" },
            { g: "D", label: "Distinction", range: "75-84%" },
            { g: "C", label: "Credit", range: "65-74%" },
            { g: "P", label: "Pass", range: "50-64%" },
            { g: "F", label: "Fail", range: "0-49%" },
          ].map(({ g, label, range }) => (
            <div key={g} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
              <span className={`badge badge-${g}`}>{g}</span>
              <span>{label} ({range})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
