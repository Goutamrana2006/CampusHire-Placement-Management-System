
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBriefcase,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaPlus,
  FaTrash,
  FaArrowLeft,
  FaEdit,
  FaTimes,
  FaUsers,
  FaCalendarAlt,
  FaCheckCircle,
  FaPowerOff,
} from "react-icons/fa";

import "../styles/recruiter-jobs.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/jobs`;
const USER_KEY = "campusHireCurrentUser";
const EMPTY_FORM = {
  jobTitle: "",
  company: "",
  location: "",
  salary: "",
  jobType: "Full-time",
  experience: "Fresher",
  description: "",
  lastDate: "",
};

function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeJob(job) {
  return {
    ...job,
    id: job._id || job.id,
    jobTitle: job.title || job.jobTitle || "",
    recruiterId:
      typeof job.recruiter === "object"
        ? job.recruiter?._id
        : job.recruiter || job.recruiterId,
    salary: job.salary || "Not disclosed",
    experience: job.experience || "Fresher",
    jobType: job.jobType || "Full-time",
    status: job.status || "Active",
    lastDate: job.lastDate || "",
  };
}

function RecruiterJobs() {
  const [user] = useState(() => readStorage(USER_KEY));
  const [jobs, setJobs] = useState([]);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [editingJobId, setEditingJobId] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isRecruiter =
    user && String(user.role).toLowerCase() === "recruiter";

  const getToken = () => localStorage.getItem("campusHireToken");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const request = async (url, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error("Your login session is missing. Please log in again.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "The request failed.");
    }

    return data;
  };

  const loadJobs = useCallback(async () => {
    if (!isRecruiter) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const data = await request(`${API_URL}/my-jobs`);
      setJobs((data.jobs || []).map(normalizeJob));
    } catch (error) {
      console.error("Unable to load recruiter jobs:", error);
      showMessage(error.message || "Unable to load your jobs.", "error");
    } finally {
      setLoading(false);
    }
  }, [isRecruiter]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const myJobs = useMemo(() => jobs, [jobs]);

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return myJobs.filter((job) => {
      const matchesSearch = [
        job.jobTitle,
        job.company,
        job.location,
        job.jobType,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      );

      const matchesStatus =
        statusFilter === "All" ||
        String(job.status).toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [myJobs, search, statusFilter]);

  const activeJobs = myJobs.filter(
    (job) => job.status === "Active"
  ).length;

  // Application records are managed by the backend application API.
  // They are not counted from the old localStorage demo data.
  const totalApplications = 0;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData({ ...EMPTY_FORM });
    setEditingJobId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (!isRecruiter) {
      showMessage("Only recruiters can manage job posts.", "error");
      return;
    }

    if (editingJobId !== null) {
      showMessage(
        "Editing is not enabled in the backend yet. Add the job update endpoint first.",
        "error"
      );
      return;
    }

    const title = formData.jobTitle.trim();
    const company = formData.company.trim();
    const location = formData.location.trim();
    const salary = formData.salary.trim();
    const description = formData.description.trim();

    if (!title || !company || !location || !salary || !description) {
      showMessage("Please complete all required fields.", "error");
      return;
    }

    if (
      formData.lastDate &&
      formData.lastDate < new Date().toLocaleDateString("en-CA")
    ) {
      showMessage("The application deadline cannot be in the past.", "error");
      return;
    }

    setSaving(true);

    try {
      const data = await request(API_URL, {
        method: "POST",
        body: JSON.stringify({
          title,
          company,
          location,
          salary,
          experience: formData.experience,
          description,
          jobType: formData.jobType,
        }),
      });

      if (data.job) {
        setJobs((previous) => [
          normalizeJob(data.job),
          ...previous.filter(
            (job) => String(job.id) !== String(data.job._id)
          ),
        ]);
      } else {
        await loadJobs();
      }

      showMessage(
        "Job published successfully and saved to MongoDB!"
      );

      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Unable to publish job:", error);
      showMessage(error.message || "Unable to publish the job.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (job) => {
    showMessage(
      `Editing "${job.jobTitle}" requires the backend update endpoint, which has not been added yet.`,
      "error"
    );
  };

  const handleDelete = (jobId) => {
    showMessage(
      "Deleting jobs requires a backend DELETE endpoint. No job was deleted.",
      "error"
    );
  };

  const handleToggleStatus = async (job) => {
    if (job.status === "Closed") {
      showMessage(
        "Reopening jobs requires a backend endpoint. This job remains closed.",
        "error"
      );
      return;
    }

    try {
      const data = await request(`${API_URL}/${job.id}/close`, {
        method: "PATCH",
      });

      const updatedJob = normalizeJob(data.job);

      setJobs((previous) =>
        previous.map((item) =>
          String(item.id) === String(job.id) ? updatedJob : item
        )
      );

      showMessage("Job closed successfully.");
    } catch (error) {
      console.error("Unable to close job:", error);
      showMessage(error.message || "Unable to close the job.", "error");
    }
  };

  const getApplicationCount = () => 0;

  if (!isRecruiter) {
    return (
      <main className="recruiter-jobs-page">
        <h2>Access Denied</h2>
        <p>Please log in with a Recruiter account to manage jobs.</p>
        <Link to="/login">Go to Login</Link>
      </main>
    );
  }

  return (
    <main className="recruiter-jobs-page">
      <div className="recruiter-jobs-header">
        <div>
          <Link to="/recruiter-dashboard" className="recruiter-back-link">
            <FaArrowLeft /> Dashboard
          </Link>

          <h1>Job Management</h1>
          <p>
            Welcome, {user.name}. Create and manage your job opportunities.
          </p>
        </div>

        <span className="recruiter-job-count">
          {myJobs.length} Job{myJobs.length !== 1 ? "s" : ""} Posted
        </span>
      </div>

      <section className="recruiter-job-panel">
        <h2>Recruiter Overview</h2>

        <div className="recruiter-overview-grid">
          <article className="recruiter-overview-card">
            <FaBriefcase />
            <span>Total Jobs</span>
            <strong>{myJobs.length}</strong>
          </article>

          <article className="recruiter-overview-card">
            <FaCheckCircle />
            <span>Active Jobs</span>
            <strong>{activeJobs}</strong>
          </article>

          <article className="recruiter-overview-card">
            <FaUsers />
            <span>Total Applications</span>
            <strong>{totalApplications}</strong>
          </article>
        </div>
      </section>

      <section className="recruiter-job-panel" id="job-form">
        <h2>
          {editingJobId !== null ? <FaEdit /> : <FaPlus />}
          {editingJobId !== null ? " Edit Job" : " Post a New Job"}
        </h2>

        <form onSubmit={handleSubmit} className="recruiter-job-form">
          <div className="recruiter-form-grid">
            <div className="recruiter-form-group">
              <label htmlFor="jobTitle">Job Title *</label>
              <input
                id="jobTitle"
                name="jobTitle"
                value={formData.jobTitle}
                onChange={handleChange}
                placeholder="e.g. Frontend Developer"
                required
              />
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="company">Company Name *</label>
              <input
                id="company"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="location">Job Location *</label>
              <input
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Bengaluru"
                required
              />
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="salary">Salary / Package *</label>
              <input
                id="salary"
                name="salary"
                value={formData.salary}
                onChange={handleChange}
                placeholder="e.g. ₹8–12 LPA"
                required
              />
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="jobType">Job Type *</label>
              <select
                id="jobType"
                name="jobType"
                value={formData.jobType}
                onChange={handleChange}
                required
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Internship</option>
                <option>Contract</option>
              </select>
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="experience">Experience *</label>
              <select
                id="experience"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                required
              >
                <option>Fresher</option>
                <option>0-1 Years</option>
                <option>1-3 Years</option>
                <option>3-5 Years</option>
                <option>5+ Years</option>
              </select>
            </div>

            <div className="recruiter-form-group">
              <label htmlFor="lastDate">Application Deadline</label>
              <input
                id="lastDate"
                name="lastDate"
                type="date"
                min={new Date().toLocaleDateString("en-CA")}
                value={formData.lastDate}
                onChange={handleChange}
              />
              <small>
                The deadline is not stored in MongoDB by the current backend.
              </small>
            </div>
          </div>

          <div className="recruiter-form-group">
            <label htmlFor="description">Job Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe responsibilities, requirements, and skills..."
              rows="5"
              required
            />
          </div>

          <div className="recruiter-form-actions">
            <button
              type="submit"
              className="recruiter-submit-btn"
              disabled={saving}
            >
              <FaPlus />
              {saving ? " Publishing..." : " Publish Job"}
            </button>

            {editingJobId !== null && (
              <button
                type="button"
                className="recruiter-cancel-btn"
                onClick={resetForm}
              >
                <FaTimes /> Cancel Edit
              </button>
            )}
          </div>

          {message && (
            <p
              className={`recruiter-job-message ${
                messageType === "error" ? "message-error" : ""
              }`}
              role="status"
            >
              {message}
            </p>
          )}
        </form>
      </section>

      <section className="recruiter-job-panel">
        <h2>
          <FaBriefcase /> My Job Posts
        </h2>

        <div className="recruiter-jobs-toolbar">
          <input
            type="search"
            aria-label="Search your job posts"
            placeholder="Search by title, company, or location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter jobs by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Jobs</option>
            <option value="Active">Active</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {loading ? (
          <p className="recruiter-empty-state">Loading your jobs...</p>
        ) : myJobs.length === 0 ? (
          <p className="recruiter-empty-state">
            You haven't posted any jobs yet.
          </p>
        ) : filteredJobs.length === 0 ? (
          <p className="recruiter-empty-state">
            No jobs match your search or selected status.
          </p>
        ) : (
          <div className="recruiter-posted-jobs">
            {filteredJobs.map((job) => {
              const isActive = job.status === "Active";

              return (
                <article className="recruiter-posted-job" key={job.id}>
                  <div className="recruiter-posted-job-info">
                    <h3>{job.jobTitle}</h3>
                    <p>{job.company}</p>

                    <div className="recruiter-job-meta">
                      <span>
                        <FaMapMarkerAlt /> {job.location}
                      </span>
                      <span>
                        <FaMoneyBillWave /> {job.salary}
                      </span>
                      <span>{job.jobType}</span>
                      <span>{job.experience}</span>
                    </div>

                    <p className="recruiter-job-description">
                      {job.description}
                    </p>

                    {job.lastDate && (
                      <p className="recruiter-job-deadline">
                        <FaCalendarAlt /> Deadline: {job.lastDate}
                      </p>
                    )}

                    <span className="recruiter-job-status">{job.status}</span>

                    <p className="recruiter-job-applications">
                      <FaUsers /> {getApplicationCount(job.id)} application(s)
                    </p>
                  </div>

                  <div className="recruiter-job-actions">
                    <button
                      type="button"
                      className="recruiter-edit-btn"
                      onClick={() => handleEdit(job)}
                    >
                      <FaEdit /> Edit
                    </button>

                    <button
                      type="button"
                      className="recruiter-toggle-btn"
                      onClick={() => handleToggleStatus(job)}
                    >
                      <FaPowerOff />
                      {isActive ? " Close Job" : " Reopen Job"}
                    </button>

                    <button
                      type="button"
                      className="recruiter-delete-btn"
                      onClick={() => handleDelete(job.id)}
                      aria-label={`Delete ${job.jobTitle}`}
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default RecruiterJobs;
