
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBriefcase,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaEye,
  FaTimes,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaGraduationCap,
  FaFileAlt,
  FaMapMarkerAlt,
  FaSearch,
  FaMoneyBillWave,
  FaFilter,
  FaSyncAlt,
  FaExclamationCircle,
  FaDownload,
} from "react-icons/fa";

import "../styles/applications.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;
const USER_KEY = "campusHireCurrentUser";
const TOKEN_KEY = "campusHireToken";

const STATUS_OPTIONS = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Rejected",
  "Selected",
];

function readCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

function normalizeRole(role) {
  return String(role || "").trim().toLowerCase();
}

function normalizeStatus(status) {
  const value = String(status || "Applied").trim().toLowerCase();

  if (value === "rejected") return "Rejected";
  if (value === "selected") return "Selected";
  if (value === "shortlisted" || value === "shortlist") {
    return "Shortlisted";
  }
  if (
    value === "under review" ||
    value === "review" ||
    value === "interview"
  ) {
    return "Under Review";
  }

  return "Applied";
}

function getStatusClass(status) {
  switch (normalizeStatus(status)) {
    case "Selected":
      return "selected";
    case "Rejected":
      return "rejected";
    case "Shortlisted":
      return "shortlisted";
    case "Under Review":
      return "under-review";
    default:
      return "applied";
  }
}

function getStatusIcon(status) {
  switch (normalizeStatus(status)) {
    case "Selected":
      return <FaCheckCircle />;
    case "Rejected":
      return <FaTimesCircle />;
    case "Shortlisted":
      return <FaCheckCircle />;
    case "Under Review":
      return <FaClock />;
    default:
      return <FaBriefcase />;
  }
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normalizeApplication(item, currentUser) {
  const job =
    item?.job && typeof item.job === "object" ? item.job : {};
  const student =
    item?.student && typeof item.student === "object"
      ? item.student
      : {};

  const resumeValue = item?.resume || item?.resumeData || "";

  return {
    id: String(item?._id || item?.id || ""),
    jobId:
      typeof item?.job === "string"
        ? item.job
        : String(job?._id || item?.jobId || ""),
    jobTitle: job?.title || item?.jobTitle || "Untitled Job",
    company: job?.company || item?.company || "Company not specified",
    location: job?.location || item?.location || "Location not specified",
    salary: job?.salary || item?.salary || "",
    experience: job?.experience || item?.experience || "",
    fullName:
      student?.name ||
      item?.fullName ||
      item?.studentName ||
      (normalizeRole(currentUser?.role) === "student"
        ? currentUser?.name
        : "") ||
      "Not provided",
    email:
      student?.email ||
      item?.email ||
      (normalizeRole(currentUser?.role) === "student"
        ? currentUser?.email
        : "") ||
      "Not provided",
    phone: student?.phone || item?.phone || "Not provided",
    qualification: item?.qualification || student?.qualification || "Not provided",
    appliedAt: item?.createdAt || item?.appliedAt || item?.updatedAt,
    resume: resumeValue,
    coverLetter: item?.coverLetter || "",
    status: normalizeStatus(item?.status),
    raw: item,
  };
}

function getApplicationsFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.applications)) return data.applications;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.applications)) {
    return data.data.applications;
  }

  return [];
}

function Applications() {
  const [currentUser, setCurrentUser] = useState(readCurrentUser);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [updatingId, setUpdatingId] = useState("");

  const role = normalizeRole(currentUser?.role);
  const isStudent = role === "student";
  const isRecruiter = role === "recruiter";
  const isTPO = role === "tpo";

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    const user = readCurrentUser();
    const token = localStorage.getItem(TOKEN_KEY);

    setCurrentUser(user);

    if (!user || !token) {
      setApplications([]);
      setError("Please log in to view applications.");
      setLoading(false);
      return;
    }

    const userRole = normalizeRole(user.role);

    let endpoint = "";

    if (userRole === "student") {
      endpoint = "/applications/my-applications";
    } else if (userRole === "recruiter") {
      endpoint = "/applications/recruiter-applications";
    } else if (userRole === "tpo") {
      endpoint = "/applications/tpo-applications";
    } else {
      setApplications([]);
      setError("Your account does not have access to applications.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message ||
            `Unable to load applications (HTTP ${response.status}).`
        );
      }

      const records = getApplicationsFromResponse(data);

      const normalized = records.map((item) =>
        normalizeApplication(item, user)
      );

      normalized.sort((a, b) => {
        const dateA = new Date(a.appliedAt || 0).getTime();
        const dateB = new Date(b.appliedAt || 0).getTime();
        return dateB - dateA;
      });

      setApplications(normalized);
    } catch (err) {
      console.error("Error loading applications:", err);
      setApplications([]);
      setError(
        err.message ||
          "Unable to connect to the backend. Check that your backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    const handleFocus = () => loadApplications();

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadApplications]);

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesStatus =
        statusFilter === "All" || application.status === statusFilter;

      const searchableText = [
        application.jobTitle,
        application.company,
        application.location,
        application.fullName,
        application.email,
        application.status,
      ]
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!query || searchableText.includes(query));
    });
  }, [applications, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: applications.length,
      applied: applications.filter((app) => app.status === "Applied").length,
      shortlisted: applications.filter(
        (app) => app.status === "Shortlisted"
      ).length,
      selected: applications.filter((app) => app.status === "Selected").length,
    }),
    [applications]
  );

  async function updateApplicationStatus(applicationId, newStatus) {
    if (!isRecruiter || !applicationId) return;

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setUpdatingId(applicationId);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/applications/${applicationId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.message || "Failed to update application status.");
      }

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? { ...application, status: normalizeStatus(newStatus) }
            : application
        )
      );

      setSelectedApplication((previous) =>
        previous?.id === applicationId
          ? { ...previous, status: normalizeStatus(newStatus) }
          : previous
      );

      setNotice(`Application status updated to "${newStatus}".`);
    } catch (err) {
      console.error("Error updating application:", err);
      setError(err.message || "Unable to update application status.");
    } finally {
      setUpdatingId("");
    }
  }

  function handleResumeDownload(application) {
    const resume = application?.resume;

    if (
      typeof resume === "string" &&
      (resume.startsWith("data:") || resume.startsWith("blob:"))
    ) {
      const link = document.createElement("a");
      link.href = resume;
      link.download = `resume-${application.fullName || "student"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    setNotice(
      "The backend returned a resume filename, but no downloadable resume URL is available."
    );
  }

  return (
    <div className="applications-page">
      <div className="applications-header">
        <div>
          <p className="applications-eyebrow">CampusHire Portal</p>
          <h1>Applications</h1>
          <p className="applications-subtitle">
            {isStudent
              ? "Track the status of your job applications."
              : isRecruiter
                ? "Review applicants and manage their application status."
                : isTPO
                  ? "View applications submitted by students across the portal."
                  : "Manage job applications."}
          </p>
        </div>

        <button
          type="button"
          className="refresh-applications-btn"
          onClick={loadApplications}
          disabled={loading}
        >
          <FaSyncAlt className={loading ? "spinning" : ""} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {notice && (
        <div className="applications-notice" role="status">
          <FaCheckCircle />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notice"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {error && (
        <div className="applications-error" role="alert">
          <FaExclamationCircle />
          <span>{error}</span>
          <button type="button" onClick={loadApplications} disabled={loading}>
            Try Again
          </button>
        </div>
      )}

      <div className="applications-stats">
        <div className="application-stat-card">
          <span className="application-stat-icon">
            <FaBriefcase />
          </span>
          <div>
            <p>Total Applications</p>
            <h3>{stats.total}</h3>
          </div>
        </div>

        <div className="application-stat-card">
          <span className="application-stat-icon">
            <FaClock />
          </span>
          <div>
            <p>Applied</p>
            <h3>{stats.applied}</h3>
          </div>
        </div>

        <div className="application-stat-card">
          <span className="application-stat-icon">
            <FaCheckCircle />
          </span>
          <div>
            <p>Shortlisted</p>
            <h3>{stats.shortlisted}</h3>
          </div>
        </div>

        <div className="application-stat-card">
          <span className="application-stat-icon">
            <FaGraduationCap />
          </span>
          <div>
            <p>Selected</p>
            <h3>{stats.selected}</h3>
          </div>
        </div>
      </div>

      <div className="applications-toolbar">
        <div className="applications-search">
          <FaSearch />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by job, company, student..."
            aria-label="Search applications"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <FaTimes />
            </button>
          )}
        </div>

        <div className="applications-filter">
          <FaFilter />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter applications by status"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="applications-loading">
          <span className="applications-spinner" />
          <p>Loading applications...</p>
        </div>
      ) : !error && filteredApplications.length === 0 ? (
        <div className="applications-empty">
          <FaBriefcase />
          <h3>
            {applications.length === 0
              ? "No applications found"
              : "No matching applications"}
          </h3>
          <p>
            {applications.length === 0
              ? isStudent
                ? "You have not applied for any jobs yet."
                : isRecruiter
                  ? "No students have applied to your jobs yet."
                  : isTPO
                    ? "There are no student applications in the system yet."
                    : "No applications are available."
              : "Try changing your search or status filter."}
          </p>

          {isStudent && (
            <Link to="/jobs" className="applications-primary-link">
              Browse Jobs
            </Link>
          )}

          {(search || statusFilter !== "All") && (
            <button
              type="button"
              className="clear-applications-filter"
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="applications-list">
          {filteredApplications.map((application) => (
            <article
              className="application-card"
              key={application.id || `${application.jobId}-${application.email}`}
            >
              <div className="application-card-main">
                <div className="application-company-icon">
                  <FaBuilding />
                </div>

                <div className="application-card-info">
                  <h3>{application.jobTitle}</h3>
                  <p className="application-company">
                    {application.company}
                  </p>

                  <div className="application-meta">
                    <span>
                      <FaMapMarkerAlt />
                      {application.location}
                    </span>
                    <span>
                      <FaCalendarAlt />
                      Applied: {formatDate(application.appliedAt)}
                    </span>
                    {application.salary && (
                      <span>
                        <FaMoneyBillWave />
                        {application.salary}
                      </span>
                    )}
                  </div>

                  {(isRecruiter || isTPO) && (
                    <div className="application-student-info">
                      <span>
                        <FaUser />
                        {application.fullName}
                      </span>
                      <span>
                        <FaEnvelope />
                        {application.email}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="application-card-actions">
                <span
                  className={`application-status ${getStatusClass(
                    application.status
                  )}`}
                >
                  {getStatusIcon(application.status)}
                  {application.status}
                </span>

                <button
                  type="button"
                  className="view-application-btn"
                  onClick={() => setSelectedApplication(application)}
                >
                  <FaEye />
                  View Details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && filteredApplications.length > 0 && (
        <p className="applications-result-count">
          Showing {filteredApplications.length} of {applications.length}{" "}
          applications
        </p>
      )}

      {selectedApplication && (
        <div
          className="application-modal-overlay"
          onClick={() => setSelectedApplication(null)}
          role="presentation"
        >
          <section
            className="application-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="application-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="application-modal-header">
              <div>
                <p className="applications-eyebrow">Application Details</p>
                <h2 id="application-modal-title">
                  {selectedApplication.jobTitle}
                </h2>
                <p>{selectedApplication.company}</p>
              </div>

              <button
                type="button"
                className="close-application-modal"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close details"
              >
                <FaTimes />
              </button>
            </div>

            <div className="application-modal-body">
              {(isRecruiter || isTPO) && (
                <section className="application-detail-section">
                  <h3>
                    <FaUser /> Student Information
                  </h3>

                  <div className="application-detail-grid">
                    <div>
                      <span>Full Name</span>
                      <p>{selectedApplication.fullName}</p>
                    </div>
                    <div>
                      <span>Email</span>
                      <p>{selectedApplication.email}</p>
                    </div>
                    <div>
                      <span>Phone</span>
                      <p>{selectedApplication.phone}</p>
                    </div>
                    <div>
                      <span>Qualification</span>
                      <p>{selectedApplication.qualification}</p>
                    </div>
                  </div>
                </section>
              )}

              <section className="application-detail-section">
                <h3>
                  <FaBriefcase /> Job Information
                </h3>

                <div className="application-detail-grid">
                  <div>
                    <span>Job Title</span>
                    <p>{selectedApplication.jobTitle}</p>
                  </div>
                  <div>
                    <span>Company</span>
                    <p>{selectedApplication.company}</p>
                  </div>
                  <div>
                    <span>Location</span>
                    <p>{selectedApplication.location}</p>
                  </div>
                  <div>
                    <span>Salary</span>
                    <p>{selectedApplication.salary || "Not specified"}</p>
                  </div>
                  <div>
                    <span>Experience</span>
                    <p>
                      {selectedApplication.experience || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <span>Applied On</span>
                    <p>{formatDate(selectedApplication.appliedAt)}</p>
                  </div>
                </div>
              </section>

              <section className="application-detail-section">
                <h3>
                  <FaFileAlt /> Resume
                </h3>

                {selectedApplication.resume ? (
                  <div className="application-resume">
                    <span>
                      {selectedApplication.resume.startsWith?.("data:") ||
                      selectedApplication.resume.startsWith?.("blob:")
                        ? "Resume file available"
                        : selectedApplication.resume}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleResumeDownload(selectedApplication)
                      }
                    >
                      <FaDownload />
                      Download
                    </button>
                  </div>
                ) : (
                  <p className="application-muted">
                    No resume was provided with this application.
                  </p>
                )}
              </section>

              <section className="application-detail-section">
                <h3>Cover Letter</h3>
                <p className="application-cover-letter">
                  {selectedApplication.coverLetter ||
                    "No cover letter was provided."}
                </p>
              </section>

              <section className="application-detail-section">
                <h3>Application Status</h3>

                <span
                  className={`application-status ${getStatusClass(
                    selectedApplication.status
                  )}`}
                >
                  {getStatusIcon(selectedApplication.status)}
                  {selectedApplication.status}
                </span>

                {isRecruiter && (
                  <div className="application-status-update">
                    <label htmlFor="application-status-select">
                      Update Status
                    </label>
                    <select
                      id="application-status-select"
                      value={selectedApplication.status}
                      disabled={updatingId === selectedApplication.id}
                      onChange={(event) =>
                        updateApplicationStatus(
                          selectedApplication.id,
                          event.target.value
                        )
                      }
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === selectedApplication.id && (
                      <span>Updating status...</span>
                    )}
                  </div>
                )}

                {isTPO && (
                  <p className="application-muted">
                    TPO accounts have read-only access to application status.
                  </p>
                )}
              </section>
            </div>

            <div className="application-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Applications;
