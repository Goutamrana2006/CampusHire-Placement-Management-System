
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaBuilding,
  FaChartBar,
  FaSignOutAlt,
  FaBriefcase,
  FaArrowRight,
  FaGraduationCap,
  FaUserTie,
  FaClipboardCheck,
} from "react-icons/fa";
import { jobs } from "../data/jobs";
import "./TpoDashboard.css";

function readArray(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function TPODashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    students: 0,
    recruiters: 0,
    jobs: 0,
    applications: 0,
  });

  useEffect(() => {
    try {
      setUser(
        JSON.parse(
          localStorage.getItem("campusHireCurrentUser") || "null"
        )
      );
    } catch {
      setUser(null);
    }

    const users = readArray("campusHireUsers");
    const recruiterJobs = readArray("campusHireRecruiterJobs");
    const applications = readArray("campusHireApplications");

    setStats({
      students: users.filter((item) => item.role === "Student").length,
      recruiters: users.filter((item) => item.role === "Recruiter").length,
      jobs: jobs.length + recruiterJobs.length,
      applications: applications.length,
    });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("campusHireCurrentUser");
    navigate("/login");
  };

  if (!user) {
    return (
      <div className="tpo-access-denied">
        <h2>Access Denied</h2>
        <p>Please log in with a TPO account.</p>
        <Link to="/login" className="tpo-primary-link">
          Go to Login
        </Link>
      </div>
    );
  }

  if (user.role !== "TPO") {
    return (
      <div className="tpo-access-denied">
        <h2>Access Denied</h2>
        <p>This dashboard is available only to TPO accounts.</p>
        <Link to="/login" className="tpo-primary-link">
          Go to Login
        </Link>
      </div>
    );
  }

  const summaryCards = [
    {
      title: "Total Students",
      value: stats.students,
      icon: <FaGraduationCap />,
      color: "blue",
    },
    {
      title: "Recruiters",
      value: stats.recruiters,
      icon: <FaUserTie />,
      color: "purple",
    },
    {
      title: "Available Jobs",
      value: stats.jobs,
      icon: <FaBriefcase />,
      color: "orange",
    },
    {
      title: "Applications",
      value: stats.applications,
      icon: <FaClipboardCheck />,
      color: "green",
    },
  ];

  const quickLinks = [
    {
      title: "Student Dashboard",
      description: "Open the student placement dashboard.",
      icon: <FaUsers />,
      path: "/student-dashboard",
    },
    {
      title: "Companies",
      description: "Explore companies registered on CampusHire.",
      icon: <FaBuilding />,
      path: "/companies",
    },
    {
      title: "Applications",
      description: "Review the existing applications page.",
      icon: <FaChartBar />,
      path: "/applications",
    },
  ];

  return (
    <div className="tpo-page">
      <header className="tpo-topbar">
        <Link to="/" className="tpo-brand">
          <span className="tpo-brand-icon">
            <FaGraduationCap />
          </span>
          <span>
            <strong>CampusHire</strong>
            <small>Placement Portal</small>
          </span>
        </Link>

        <button className="tpo-logout" onClick={handleLogout}>
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </header>

      <main className="tpo-main">
        <section className="tpo-welcome">
          <div>
            <span className="tpo-eyebrow">TRAINING & PLACEMENT</span>
            <h1>Welcome back, {user.name || "TPO"}!</h1>
            <p>
              Monitor placement activity and explore your CampusHire portal.
            </p>
          </div>

          <div className="tpo-welcome-icon">
            <FaGraduationCap />
          </div>
        </section>

        <section className="tpo-section">
          <div className="tpo-section-heading">
            <div>
              <h2>Placement Overview</h2>
              <p>Current totals from your browser's saved demo data.</p>
            </div>
          </div>

          <div className="tpo-stats-grid">
            {summaryCards.map((card) => (
              <article className="tpo-stat-card" key={card.title}>
                <div className={`tpo-stat-icon ${card.color}`}>
                  {card.icon}
                </div>
                <div className="tpo-stat-info">
                  <p>{card.title}</p>
                  <h3>{card.value}</h3>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="tpo-section">
          <div className="tpo-section-heading">
            <div>
              <h2>Quick Access</h2>
              <p>Navigate to important placement portal sections.</p>
            </div>
          </div>

          <div className="tpo-links-grid">
            {quickLinks.map((item) => (
              <article className="tpo-link-card" key={item.title}>
                <div className="tpo-link-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <Link to={item.path} className="tpo-card-link">
                  Open Section <FaArrowRight />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <footer className="tpo-footer">
          <span>CampusHire Placement Management System</span>
          <span>Training & Placement Officer</span>
        </footer>
      </main>
    </div>
  );
}

export default TPODashboard;
