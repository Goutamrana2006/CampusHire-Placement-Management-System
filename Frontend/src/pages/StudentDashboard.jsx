import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBriefcase,
  FaFileAlt,
  FaCalendarCheck,
  FaUser,
  FaSearch,
  FaArrowRight,
  FaBuilding,
  FaSignOutAlt,
  FaCamera,
} from "react-icons/fa";

import { jobs } from "../data/jobs";
import "../styles/student-dashboard.css";
import API_BASE_URL from "../config/api";
const USER_KEY = "campusHireCurrentUser";
const USERS_KEY = "campusHireUsers";
const TOKEN_KEY = "campusHireToken";
const API_URL = API_BASE_URL;
const MAX_PHOTO_SIZE = 2 * 1024 * 1024;

function getStoredData(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;

    const parsed = JSON.parse(stored);
    return parsed ?? fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
}

function normalizeStatus(status) {
  const value = String(status || "Applied").trim().toLowerCase();

  if (value.includes("reject")) return "Rejected";
  if (value.includes("select")) return "Selected";
  if (value.includes("interview")) return "Interview";
  if (value.includes("shortlist")) return "Shortlisted";
  if (value.includes("review")) return "Under Review";

  return "Applied";
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StudentDashboard() {
  const navigate = useNavigate();
  const photoInputRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(() => {
    const user = getStoredData(USER_KEY, {});
    return user && typeof user === "object" && !Array.isArray(user)
      ? user
      : {};
  });

  // Applications now come from the backend, not localStorage.
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState("");
  const [photoMessage, setPhotoMessage] = useState("");

  const loadApplications = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setApplications([]);
      setApplicationsError("Please log in again to load your applications.");
      setApplicationsLoading(false);
      return;
    }

    setApplicationsLoading(true);
    setApplicationsError("");

    try {
      const response = await fetch(
        `${API_URL}/applications/my-applications`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load your applications."
        );
      }

      // The API returns populated job information from MongoDB.
      const fetchedApplications = Array.isArray(data.applications)
        ? data.applications
        : [];

      setApplications(
        fetchedApplications
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            ...item,
            id: item._id,
            jobId: item.job?._id || item.job,
            jobTitle: item.job?.title || "Job Title Not Available",
            company: item.job?.company || "Company Not Available",
            appliedAt: item.createdAt || item.appliedAt,
            status: normalizeStatus(item.status),
          }))
          .sort((a, b) => {
            const dateA = new Date(a.appliedAt || 0).getTime();
            const dateB = new Date(b.appliedAt || 0).getTime();
            return dateB - dateA;
          })
      );
    } catch (error) {
      console.error("Dashboard application loading error:", error);
      setApplicationsError(
        error.message || "Unable to load your applications."
      );
      setApplications([]);
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  useEffect(() => {
    function refreshUser() {
      const user = getStoredData(USER_KEY, {});
      setCurrentUser(
        user && typeof user === "object" && !Array.isArray(user)
          ? user
          : {}
      );
    }

    refreshUser();
    loadApplications();

    // Refresh the dashboard when returning to this browser tab.
    function handleFocus() {
      refreshUser();
      loadApplications();
    }

    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleFocus);
    };
  }, [loadApplications]);

  // The backend already returns only this logged-in student's applications.
  const userApplications = useMemo(
    () => applications,
    [applications]
  );

  const interviewCount = userApplications.filter(
    (application) => normalizeStatus(application.status) === "Interview"
  ).length;

  const companies = useMemo(
    () => [...new Set(jobs.map((job) => job.company).filter(Boolean))],
    []
  );

  const recentApplications = useMemo(
    () => userApplications.slice(0, 5),
    [userApplications]
  );

  const handleLogout = () => {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    navigate("/login", { replace: true });
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    setPhotoMessage("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoMessage("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoMessage("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const photoData = reader.result;

      if (typeof photoData !== "string") {
        setPhotoMessage("Could not read this image. Please try another.");
        return;
      }

      const updatedUser = {
        ...currentUser,
        profilePhoto: photoData,
      };

      try {
        localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));

        const storedUsers = getStoredData(USERS_KEY, []);

        if (Array.isArray(storedUsers)) {
          const updatedUsers = storedUsers.map((savedUser) => {
            const sameUser =
              (currentUser.id && savedUser.id === currentUser.id) ||
              (currentUser._id && savedUser._id === currentUser._id) ||
              (currentUser.email &&
                String(savedUser.email || "").trim().toLowerCase() ===
                  String(currentUser.email).trim().toLowerCase());

            return sameUser
              ? { ...savedUser, profilePhoto: photoData }
              : savedUser;
          });

          localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
        }

        setCurrentUser(updatedUser);
        setPhotoMessage("Profile photo saved.");
      } catch (error) {
        console.error("Unable to save profile photo:", error);
        setPhotoMessage(
          "Unable to save this photo. Try a smaller image."
        );
      }
    };

    reader.onerror = () => {
      setPhotoMessage("Could not read this image. Please try again.");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  if (!currentUser || !currentUser.email) {
    return (
      <div className="student-access-message">
        <h2>Please log in</h2>
        <p>Log in with your student account to view your dashboard.</p>
        <Link to="/login" className="student-primary-button">
          Go to Login
        </Link>
      </div>
    );
  }

  if (currentUser.role !== "Student") {
    return (
      <div className="student-access-message">
        <h2>Student access only</h2>
        <p>Please log in with a student account to open this dashboard.</p>
        <Link to="/login" className="student-primary-button">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <header className="student-topbar">
        <Link to="/student-dashboard" className="student-brand">
          <span className="student-brand-mark">
            <FaBriefcase />
          </span>
          <span>
            <strong>CampusHire</strong>
            <small>Student Placement Portal</small>
          </span>
        </Link>

        <div className="student-topbar-actions">
          <Link to="/profile" className="student-profile-nav">
            <FaUser /> My Profile
          </Link>

          <button
            type="button"
            className="student-logout-button"
            onClick={handleLogout}
          >
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </header>

      <main className="dashboard-container dashboard-main">
        <section className="student-hero">
          <div className="student-hero-copy">
            <span className="dashboard-label">STUDENT DASHBOARD</span>
            <h1>Welcome back, {currentUser.name || "Student"}!</h1>
            <p>
              Your next opportunity starts here. Manage applications, explore
              companies, and get ready for your next career move.
            </p>

            <Link to="/jobs" className="student-hero-button">
              Explore Jobs <FaArrowRight />
            </Link>
          </div>

          <div className="student-profile-panel">
            <div className="student-avatar-wrap">
              {currentUser.profilePhoto ? (
                <img
                  src={currentUser.profilePhoto}
                  alt="Student profile"
                  className="student-avatar-image"
                />
              ) : (
                <div className="student-avatar-placeholder">
                  <FaUser />
                </div>
              )}

              <button
                type="button"
                className="student-photo-edit"
                aria-label="Upload profile photo"
                title="Upload profile photo"
                onClick={() => photoInputRef.current?.click()}
              >
                <FaCamera />
              </button>
            </div>

            <input
              ref={photoInputRef}
              className="student-photo-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
            />

            <h2>{currentUser.name || "Student"}</h2>
            <p>{currentUser.email}</p>
            <span className="student-role-pill">Student Account</span>

            <button
              type="button"
              className="student-change-photo"
              onClick={() => photoInputRef.current?.click()}
            >
              {currentUser.profilePhoto ? "Change Photo" : "Upload Photo"}
            </button>

            <small className="student-photo-hint">
              JPG, PNG or WebP · Max 2 MB
            </small>

            {photoMessage && (
              <p className="student-photo-message" role="status">
                {photoMessage}
              </p>
            )}
          </div>
        </section>

        <section className="dashboard-stats">
          <div className="dashboard-stat-card">
            <div className="stat-icon">
              <FaFileAlt />
            </div>
            <div>
              <span>Total Applications</span>
              <strong>
                {applicationsLoading ? "..." : userApplications.length}
              </strong>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-icon">
              <FaBriefcase />
            </div>
            <div>
              <span>Available Jobs</span>
              <strong>{jobs.length}</strong>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-icon">
              <FaCalendarCheck />
            </div>
            <div>
              <span>Interview Applications</span>
              <strong>{interviewCount}</strong>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-icon">
              <FaBuilding />
            </div>
            <div>
              <span>Hiring Companies</span>
              <strong>{companies.length}</strong>
            </div>
          </div>
        </section>

        <section className="quick-actions">
          <div className="section-heading">
            <div>
              <span>QUICK ACTIONS</span>
              <h2>What would you like to do?</h2>
            </div>
          </div>

          <div className="quick-action-grid">
            <Link to="/jobs" className="quick-action-card">
              <div className="quick-action-icon">
                <FaSearch />
              </div>
              <div>
                <h3>Find Jobs</h3>
                <p>Search for placement opportunities.</p>
              </div>
              <FaArrowRight className="action-arrow" />
            </Link>

            <Link to="/companies" className="quick-action-card">
              <div className="quick-action-icon">
                <FaBuilding />
              </div>
              <div>
                <h3>Explore Companies</h3>
                <p>Discover companies hiring students.</p>
              </div>
              <FaArrowRight className="action-arrow" />
            </Link>

            <Link to="/applications" className="quick-action-card">
              <div className="quick-action-icon">
                <FaFileAlt />
              </div>
              <div>
                <h3>My Applications</h3>
                <p>Track your submitted applications.</p>
              </div>
              <FaArrowRight className="action-arrow" />
            </Link>

            <Link to="/profile" className="quick-action-card">
              <div className="quick-action-icon">
                <FaUser />
              </div>
              <div>
                <h3>My Profile</h3>
                <p>View and manage your profile details.</p>
              </div>
              <FaArrowRight className="action-arrow" />
            </Link>
          </div>
        </section>

        <section className="recent-applications">
          <div className="section-heading">
            <div>
              <span>APPLICATIONS</span>
              <h2>Recent Applications</h2>
            </div>

            <Link to="/applications" className="view-all">
              View All <FaArrowRight />
            </Link>
          </div>

          {applicationsLoading ? (
            <div className="empty-applications">
              <h3>Loading applications...</h3>
              <p>Please wait while we fetch your applications.</p>
            </div>
          ) : applicationsError ? (
            <div className="empty-applications">
              <div className="empty-icon">
                <FaFileAlt />
              </div>
              <h3>Unable to load applications</h3>
              <p>{applicationsError}</p>
              <button
                type="button"
                className="browse-jobs-button"
                onClick={loadApplications}
              >
                Try Again
              </button>
            </div>
          ) : recentApplications.length === 0 ? (
            <div className="empty-applications">
              <div className="empty-icon">
                <FaFileAlt />
              </div>
              <h3>No applications yet</h3>
              <p>
                You haven't applied for any jobs yet. Start exploring
                opportunities today.
              </p>
              <Link to="/jobs" className="browse-jobs-button">
                Browse Jobs <FaArrowRight />
              </Link>
            </div>
          ) : (
            <div className="application-list">
              {recentApplications.map((application) => {
                const status = normalizeStatus(application.status);

                return (
                  <div
                    className="application-item"
                    key={application._id || application.id}
                  >
                    <div className="application-icon">
                      <FaBriefcase />
                    </div>

                    <div className="application-info">
                      <h3>{application.jobTitle}</h3>
                      <p>{application.company}</p>
                    </div>

                    <div className="application-status">
                      <span>{status}</span>
                      <small>{formatDate(application.appliedAt)}</small>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <footer className="student-dashboard-footer">
          <span>© {new Date().getFullYear()} CampusHire</span>
          <span>Building your career, one opportunity at a time.</span>
        </footer>
      </main>
    </div>
  );
}

export default StudentDashboard;
