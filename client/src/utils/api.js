const BASE = process.env.REACT_APP_API_URL || "/api";

async function req(method, path, body) {
  const opts = { method, headers: {} };
  if (body instanceof FormData) {
    opts.body = body;
  } else if (body) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }

  let r;
  try {
    r = await fetch(`${BASE}${path}`, opts);
  } catch (networkErr) {
    throw new Error("Cannot reach the server. Make sure the backend is running on port 5000.");
  }

  const contentType = r.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await r.text();
    const preview = text.replace(/<[^>]+>/g, "").trim().substring(0, 120);
    throw new Error(
      r.ok
        ? `Unexpected response from server (not JSON): ${preview}`
        : `Server error ${r.status}: ${preview || r.statusText}`
    );
  }

  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `Request failed (${r.status})`);
  return data;
}

// Assessments
export const submitAssessment = (fd) => req("POST", "/assess", fd);
export const getAssessment = (id) => req("GET", `/assess/${id}`);
export const listAssessments = () => req("GET", "/assess");
export const deleteAssessment = (id) => req("DELETE", `/assess/${id}`);
export const overrideAssessment = (id, body) => req("PATCH", `/assess/${id}/override`, body);
export const getReportURL = (id) => `${BASE}/assess/${id}/report`;

export const pollAssessment = (id, cb) => {
  const iv = setInterval(async () => {
    try {
      const d = await getAssessment(id);
      cb(d);
      if (d.status === "completed" || d.status === "failed") clearInterval(iv);
    } catch {}
  }, 2000);
  return () => clearInterval(iv);
};

// Rubrics
export const listRubrics = () => req("GET", "/rubrics");
export const getRubric = (id) => req("GET", `/rubrics/${id}`);
export const createRubric = (fd) => req("POST", "/rubrics", fd);
export const updateRubric = (id, body) => req("PUT", `/rubrics/${id}`, body);
export const deleteRubric = (id) => req("DELETE", `/rubrics/${id}`);

// Units
export const listUnits = () => req("GET", "/units");
export const getUnit = (id) => req("GET", `/units/${id}`);
export const createUnit = (body) => req("POST", "/units", body);
export const updateUnit = (id, body) => req("PUT", `/units/${id}`, body);
export const deleteUnit = (id) => req("DELETE", `/units/${id}`);

// Students
export const addStudent = (unitId, body) => req("POST", `/units/${unitId}/students`, body);
export const removeStudent = (unitId, studentId) => req("DELETE", `/units/${unitId}/students/${studentId}`);

// Groups
export const addGroup = (unitId, body) => req("POST", `/units/${unitId}/groups`, body);
export const updateGroup = (unitId, groupId, body) => req("PUT", `/units/${unitId}/groups/${groupId}`, body);
export const removeGroup = (unitId, groupId) => req("DELETE", `/units/${unitId}/groups/${groupId}`);
