
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaGraduationCap,
  FaBriefcase,
  FaClipboardCheck,
  FaUsers,
  FaBuilding,
  FaChartBar,
  FaSignOutAlt,
  FaArrowRight,
  FaPlus,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaSyncAlt,
} from "react-icons/fa";
import "./RecruiterDashboard.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;

function RecruiterDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("campusHireToken");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [jobsResponse, applicationsResponse] = await Promise.all([
        fetch(`${API_URL}/jobs/my-jobs`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/applications/recruiter-applications`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const jobsData = await jobsResponse.json();
      const applicationsData = await applicationsResponse.json();

      if (!jobsResponse.ok) {
        throw new Error(jobsData.message || "Unable to load your jobs.");
      }

      if (!applicationsResponse.ok) {
        throw new Error(
          applicationsData.message || "Unable to load applications."
        );
      }

      setJobs(Array.isArray(jobsData) ? jobsData : jobsData.jobs || []);
      setApplications(
        Array.isArray(applicationsData)
          ? applicationsData
          : applicationsData.applications || []
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Check that your backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedUser = JSON.parse(
        localStorage.getItem("campusHireCurrentUser") || "null"
      );
      setUser(savedUser);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "Recruiter") {
      loadDashboard();
    } else if (user && user.role !== "Recruiter") {
      setLoading(false);
    }
  }, [user, loadDashboard]);

  const handleLogout = () => {
    localStorage.removeItem("campusHireCurrentUser");
    localStorage.removeItem("campusHireToken");
    navigate("/login");
  };

  if (!user) {
    return (
      <div className="recruiter-access-denied">
        <h2>Login Required</h2>
        <p>Please log in with your Recruiter account to continue.</p>
        <Link to="/login" className="recruiter-primary-link">
          Go to Login
        </Link>
      </div>
    );
  }

  if (user.role !== "Recruiter") {
    return (
      <div className="recruiter-access-denied">
        <h2>Access Denied</h2>
        <p>This dashboard is available only to Recruiter accounts.</p>
        <Link to="/login" className="recruiter-primary-link">
          Go to Login
        </Link>
      </div>
    );
  }

  const activeJobs = jobs.filter(
    (job) => String(job.status || "Active").toLowerCase() === "active"
  ).length;

  const closedJobs = jobs.length - activeJobs;

  const pendingApplications = applications.filter((application) =>
    ["Applied", "Under Review"].includes(application.status)
  ).length;

  const summaryCards = [
    {
      title: "Total Jobs Posted",
      value: jobs.length,
      icon: <FaBriefcase />,
      color: "blue",
    },
    {
      title: "Active Jobs",
      value: activeJobs,
      icon: <FaCheckCircle />,
      color: "green",
    },
    {
      title: "Applications Received",
      value: applications.length,
      icon: <FaClipboardCheck />,
      color: "purple",
    },
    {
      title: "Pending Reviews",
      value: pendingApplications,
      icon: <FaClock />,
      color: "orange",
    },
  ];

  const quickLinks = [
    {
      title: "Manage Job Postings",
      description: "Create, review, and manage your recruitment opportunities.",
      icon: <FaBriefcase />,
      path: "/recruiter-jobs",
      action: "Manage Jobs",
    },
    {
      title: "Review Applications",
      description: "Review candidate applications and update their status.",
      icon: <FaClipboardCheck />,
      path: "/applications",
      action: "View Applications",
    },
    {
      title: "Explore Companies",
      description: "Explore company information available on CampusHire.",
      icon: <FaBuilding />,
      path: "/companies",
      action: "Explore Companies",
    },
  ];

  return (
    <div className="recruiter-dashboard-page">
      <header className="recruiter-dashboard-topbar">
        <Link to="/" className="recruiter-dashboard-brand">
          <span className="recruiter-dashboard-brand-icon">
            <FaGraduationCap />
          </span>
          <span>
            <strong>CampusHire</strong>
            <small>Placement Portal</small>
          </span>
        </Link>

        <div className="recruiter-topbar-actions">
          <span className="recruiter-role-label">
            <FaBuilding /> Recruiter Portal
          </span>
          <button
            className="recruiter-dashboard-logout"
            onClick={handleLogout}
          >
            <FaSignOutAlt />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="recruiter-dashboard-main">
        <section className="recruiter-dashboard-welcome">
          <div>
            <span className="recruiter-dashboard-eyebrow">
              RECRUITMENT MANAGEMENT
            </span>
            <h1>Welcome back, {user.name || "Recruiter"}!</h1>
            <p>
              Manage your job openings, review candidates, and build your
              recruitment pipeline with CampusHire.
            </p>

            <Link
              to="/recruiter-jobs"
              className="recruiter-dashboard-primary-button"
            >
              <FaPlus /> Manage Job Postings
            </Link>
          </div>

          <div className="recruiter-dashboard-welcome-icon">
            <FaBriefcase />
          </div>
        </section>

        {error && (
          <div className="recruiter-dashboard-error" role="alert">
            <div>
              <strong>Dashboard data unavailable</strong>
              <p>{error}</p>
            </div>
            <button onClick={loadDashboard} type="button">
              <FaSyncAlt /> Retry
            </button>
          </div>
        )}

        <section className="recruiter-dashboard-section">
          <div className="recruiter-dashboard-section-heading">
            <div>
              <h2>Recruitment Overview</h2>
              <p>
                A snapshot of your job postings and candidate applications.
              </p>
            </div>

            <button
              className="recruiter-dashboard-refresh"
              onClick={loadDashboard}
              disabled={loading}
              type="button"
            >
              <FaSyncAlt className={loading ? "recruiter-spinning" : ""} />
              Refresh
            </button>
          </div>

          <div className="recruiter-dashboard-stats-grid">
            {summaryCards.map((card) => (
              <article
                className="recruiter-dashboard-stat-card"
                key={card.title}
              >
                <div
                  className={`recruiter-dashboard-stat-icon ${card.color}`}
                >
                  {card.icon}
                </div>
                <div className="recruiter-dashboard-stat-info">
                  <p>{card.title}</p>
                  <h3>
                    {loading ? "—" : card.value}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="recruiter-dashboard-section">
          <div className="recruiter-dashboard-section-heading">
            <div>
              <h2>Quick Access</h2>
              <p>Jump directly to your most-used recruitment tools.</p>
            </div>
          </div>

          <div className="recruiter-dashboard-links-grid">
            {quickLinks.map((item) => (
              <article
                className="recruiter-dashboard-link-card"
                key={item.title}
              >
                <div className="recruiter-dashboard-link-icon">
                  {item.icon}
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <Link
                  to={item.path}
                  className="recruiter-dashboard-card-link"
                >
                  {item.action} <FaArrowRight />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="recruiter-dashboard-section">
          <div className="recruiter-dashboard-section-heading">
            <div>
              <h2>Recent Job Postings</h2>
              <p>Check the current status of your latest opportunities.</p>
            </div>
            <Link
              to="/recruiter-jobs"
              className="recruiter-dashboard-text-link"
            >
              View all <FaArrowRight />
            </Link>
          </div>

          {loading ? (
            <div className="recruiter-dashboard-empty">
              Loading your job postings...
            </div>
          ) : jobs.length === 0 ? (
            <div className="recruiter-dashboard-empty">
              <div className="recruiter-dashboard-empty-icon">
                <FaBriefcase />
              </div>
              <h3>No jobs posted yet</h3>
              <p>
                Create your first job posting to start receiving applications.
              </p>
              <Link
                to="/recruiter-jobs"
                className="recruiter-dashboard-primary-button"
              >
                <FaPlus /> Create a Job
              </Link>
            </div>
          ) : (
            <div className="recruiter-dashboard-jobs-list">
              {jobs.slice(0, 5).map((job) => {
                const status =
                  String(job.status || "Active").toLowerCase() === "active"
                    ? "Active"
                    : "Closed";

                return (
                  <article
                    className="recruiter-dashboard-job-row"
                    key={job._id || job.id}
                  >
                    <div className="recruiter-dashboard-job-icon">
                      <FaBriefcase />
                    </div>
                    <div className="recruiter-dashboard-job-info">
                      <h3>{job.title || job.jobTitle || "Untitled Job"}</h3>
                      <p>
                        <FaBuilding /> {job.company || "Company"}
                        <span>•</span>
                        {job.location || "Location not specified"}
                      </p>
                    </div>
                    <span
                      className={`recruiter-dashboard-status ${
                        status === "Active" ? "active" : "closed"
                      }`}
                    >
                      {status === "Active" ? (
                        <FaCheckCircle />
                      ) : (
                        <FaTimesCircle />
                      )}
                      {status}
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="recruiter-dashboard-footer">
          <span>CampusHire Placement Management System</span>
          <span>Recruiter Dashboard</span>
        </footer>
      </main>
    </div>
  );
}

export default RecruiterDashboard;
