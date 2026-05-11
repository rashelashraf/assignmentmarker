import React from "react";
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from "react-router-dom";
import AssessPage from "./pages/AssessPage";
import ResultsPage from "./pages/ResultsPage";
import HistoryPage from "./pages/HistoryPage";
import RubricsPage from "./pages/RubricsPage";
import UnitsPage from "./pages/UnitsPage";
import UnitDetailPage from "./pages/UnitDetailPage";

function Sidebar() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">📝</div>
        <div>
          <div className="sidebar-logo-text">FeedbackGen</div>
          <div className="sidebar-logo-sub">AI Assessment Tool</div>
        </div>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section">Assessment</div>
        <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
          <span className="nav-item-icon">⚡</span> New Assessment
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
          <span className="nav-item-icon">🕐</span> History
        </NavLink>

        <div className="sidebar-section">Setup</div>
        <NavLink to="/rubrics" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
          <span className="nav-item-icon">📋</span> Rubric Library
        </NavLink>
        <NavLink to="/units" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
          <span className="nav-item-icon">🏫</span> Units & Students
        </NavLink>
      </nav>
    </aside>
  );
}

function App() {
  return (
    <Router>
      <div className="app-shell">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<AssessPage />} />
            <Route path="/results/:id" element={<ResultsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/rubrics" element={<RubricsPage />} />
            <Route path="/units" element={<UnitsPage />} />
            <Route path="/units/:id" element={<UnitDetailPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
