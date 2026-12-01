
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaBriefcase,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaGraduationCap,
  FaFileUpload,
  FaBuilding,
  FaClock,
  FaArrowRight,
  FaLock,
} from "react-icons/fa";

import { jobs as sampleJobs } from "../data/jobs";
import "../styles/apply-job.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;
const CURRENT_USER_KEY = "campusHireCurrentUser";
const TOKEN_KEY = "campusHireToken";
const MAX_RESUME_SIZE = 5 * 1024 * 1024;

const MONGO_ID_PATTERN = /^[a-f\d]{24}$/i;

function isMongoId(id) {
  return MONGO_ID_PATTERN.test(String(id || ""));
}

function readCurrentUser() {
  try {
    const saved = localStorage.getItem(CURRENT_USER_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error("Unable to read current user:", error);
    return null;
  }
}

function validResume(file) {
  if (!file || file.size <= 0 || file.size > MAX_RESUME_SIZE) {
    return false;
  }

  if (!/\.(pdf|doc|docx)$/i.test(file.name)) {
    return false;
  }

  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/octet-stream",
    "",
  ];

  return allowedTypes.includes(file.type);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () =>
      reject(new Error("Resume could not be read."));

    reader.readAsDataURL(file);
  });
}

function normalizeJob(job, source = "database") {
  if (!job) return null;

  const id = String(job._id || job.id || "");

  return {
    ...job,
    id,
    jobTitle: job.title || job.jobTitle || "Untitled Job",
    company: job.company || "Unknown Company",
    location: job.location || "Not specified",
    salary: job.salary || "Not disclosed",
    experience: job.experience || "Not specified",
    jobType: job.jobType || "Full-time",
    description: job.description || "",
    skills: Array.isArray(job.skills) ? job.skills : [],
    isDatabaseJob: source === "database" && isMongoId(job._id),
  };
}

function findDemoJob(id) {
  const demoJob = sampleJobs.find(
    (item) => String(item.id) === String(id)
  );

  return demoJob ? normalizeJob(demoJob, "demo") : null;
}

function ApplyJob() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [jobLoading, setJobLoading] = useState(true);
  const [jobError, setJobError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState(readCurrentUser);

  useEffect(() => {
    let cancelled = false;

    async function fetchJob() {
      setJobLoading(true);
      setJobError("");
      setJob(null);

      // Demo IDs are not MongoDB IDs. Look them up locally first.
      if (!isMongoId(id)) {
        const demoJob = findDemoJob(id);

        if (!cancelled) {
          if (demoJob) {
            setJob(demoJob);
          } else {
            setJobError("This job could not be found.");
          }

          setJobLoading(false);
        }

        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/jobs/${encodeURIComponent(id)}`
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message ||
              data.error ||
              (response.status === 404
                ? "This job could not be found or is no longer active."
                : "Unable to load this job.")
          );
        }

        const fetchedJob = normalizeJob(data.job || data, "database");

        if (!fetchedJob || !fetchedJob.isDatabaseJob) {
          throw new Error("The server returned an invalid job record.");
        }

        if (!cancelled) {
          setJob(fetchedJob);
        }
      } catch (error) {
        console.error("Unable to load selected job:", error);

        if (!cancelled) {
          setJobError(
            error.message ||
              "Unable to connect to the server. Check that the backend is running."
          );
        }
      } finally {
        if (!cancelled) {
          setJobLoading(false);
        }
      }
    }

    fetchJob();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!job) {
      alert("Job not found. Please return to the Jobs page.");
      return;
    }

    const user = readCurrentUser();
    const token = localStorage.getItem(TOKEN_KEY);

    setCurrentUser(user);

    if (!user || !token) {
      alert("Please log in with a Student account before applying.");
      navigate("/login");
      return;
    }

    if (user.role !== "Student") {
      alert("Only student accounts can submit job applications.");
      return;
    }

    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const email = String(formData.get("email") || "")
      .trim()
      .toLowerCase();

    if (!email) {
      alert("Please enter your email address.");
      return;
    }

    const resumeFile = formData.get("resume");

    if (!(resumeFile instanceof File) || !validResume(resumeFile)) {
      alert("Select a valid PDF, DOC, or DOCX resume up to 5 MB.");
      return;
    }

    // Do not send demo IDs to a backend expecting MongoDB ObjectIds.
    if (!job.isDatabaseJob || !isMongoId(job.id)) {
      alert(
        "This is a demo job. It is visible for demonstration, but applications can only be submitted for jobs stored in the database. Please select a live database job."
      );
      return;
    }

    try {
      setSubmitting(true);

      const resumeData = await readFileAsDataURL(resumeFile);
      const coverLetter = String(
        formData.get("coverLetter") || ""
      ).trim();

      const response = await fetch(`${API_URL}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId: job.id,
          resume: resumeData,
          coverLetter,
          email,
          phone: String(formData.get("phone") || "").trim(),
          qualification: String(
            formData.get("qualification") || ""
          ),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        alert(
          result.message ||
            "Your session is invalid or you do not have permission to apply."
        );

        if (response.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(CURRENT_USER_KEY);
          setCurrentUser(null);
          navigate("/login");
        }

        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message ||
            result.error ||
            `Application failed (${response.status}).`
        );
      }

      alert(`Application submitted successfully for ${job.jobTitle}!`);
      form.reset();
      navigate("/applications");
    } catch (error) {
      console.error("Application submission failed:", error);

      alert(
        error.message ||
          "Unable to submit your application. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (jobLoading) {
    return (
      <div className="apply-job-page">
        <main className="apply-job-container apply-job-main">
          <section className="application-form-card">
            <h2>Loading job details...</h2>
            <p>Please wait while we retrieve this job.</p>
          </section>
        </main>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="apply-job-page">
        <main className="apply-job-container apply-job-main">
          <section className="application-form-card">
            <h2>Job Not Found</h2>
            <p>
              {jobError ||
                "This job may have been removed or the link may be invalid."}
            </p>
            <Link to="/jobs" className="cancel-button">
              Browse Available Jobs
            </Link>
          </section>
        </main>
      </div>
    );
  }

  const isStudent = currentUser?.role === "Student";
  const isLoggedIn = Boolean(
    currentUser && localStorage.getItem(TOKEN_KEY)
  );
  const title = job.jobTitle || "Job Opportunity";

  return (
    <div className="apply-job-page">
      <section className="apply-job-header">
        <div className="apply-job-container">
          <Link to="/jobs" className="back-to-company">
            <FaArrowLeft /> Back to Jobs
          </Link>

          <div className="apply-job-title">
            <div className="apply-job-icon">
              <FaBriefcase />
            </div>
            <div>
              <span>JOB APPLICATION</span>
              <h1>{title}</h1>
              <p>{job.company}</p>
            </div>
          </div>
        </div>
      </section>

      <main className="apply-job-container apply-job-main">
        <div className="apply-layout">
          <aside className="job-summary">
            <h2>Job Summary</h2>

            <div className="summary-item">
              <FaBriefcase />
              <div>
                <span>Position</span>
                <strong>{title}</strong>
              </div>
            </div>

            <div className="summary-item">
              <FaBuilding />
              <div>
                <span>Company</span>
                <strong>{job.company}</strong>
              </div>
            </div>

            <div className="summary-item">
              <FaMapMarkerAlt />
              <div>
                <span>Location</span>
                <strong>{job.location}</strong>
              </div>
            </div>

            <div className="summary-item">
              <FaMoneyBillWave />
              <div>
                <span>Salary</span>
                <strong>{job.salary}</strong>
              </div>
            </div>

            <div className="summary-item">
              <FaGraduationCap />
              <div>
                <span>Experience</span>
                <strong>{job.experience}</strong>
              </div>
            </div>

            <div className="summary-item">
              <FaClock />
              <div>
                <span>Job Type</span>
                <strong>{job.jobType}</strong>
              </div>
            </div>
          </aside>

          <section className="application-form-card">
            {!isStudent ? (
              <div
                className="student-login-notice"
                role="alert"
                aria-labelledby="student-login-title"
              >
                <div className="student-login-icon">
                  <FaGraduationCap />
                </div>

                <div className="student-login-content">
                  <span className="student-login-eyebrow">
                    APPLICATION ACCESS
                  </span>

                  <h2 id="student-login-title">
                    {isLoggedIn
                      ? "Student Account Required"
                      : "Student Login Required"}
                  </h2>

                  <p>
                    {isLoggedIn
                      ? "You are signed in with a non-student account. Please use your Student account to apply."
                      : "Sign in with your Student account to submit your application."}
                  </p>

                  <Link to="/login" className="student-login-link">
                    <FaLock />
                    Log in to continue
                    <FaArrowRight />
                  </Link>

                  <p className="student-login-footnote">
                    You can still view the job details while browsing
                    opportunities.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="form-heading">
                  <span>APPLICATION FORM</span>
                  <h2>Apply for this Position</h2>
                  <p>
                    Fill in your details carefully to submit your application.
                  </p>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="fullName">
                        <FaUser /> Full Name
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        name="fullName"
                        placeholder="Enter your full name"
                        autoComplete="name"
                        defaultValue={currentUser?.name || ""}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="email">
                        <FaEnvelope /> Email Address
                      </label>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        placeholder="Enter your email address"
                        autoComplete="email"
                        defaultValue={currentUser?.email || ""}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="phone">
                        <FaPhone /> Phone Number
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        name="phone"
                        pattern="[0-9()+\s-]{10,18}"
                        title="Enter a valid phone number using digits, spaces, +, parentheses, or hyphens."
                        autoComplete="tel"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="qualification">
                        <FaGraduationCap /> Highest Qualification
                      </label>
                      <select
                        id="qualification"
                        name="qualification"
                        required
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Select qualification
                        </option>
                        <option value="BCA">BCA</option>
                        <option value="BTech">B.Tech</option>
                        <option value="MCA">MCA</option>
                        <option value="MTech">M.Tech</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="resume">
                      <FaFileUpload /> Resume
                    </label>

                    <div className="resume-upload">
                      <FaFileUpload />
                      <input
                        id="resume"
                        type="file"
                        name="resume"
                        accept=".pdf,.doc,.docx"
                        required
                        onChange={(event) => {
                          const file = event.target.files?.[0];

                          if (file && !validResume(file)) {
                            alert(
                              "Select a valid PDF, DOC, or DOCX resume up to 5 MB."
                            );
                            event.target.value = "";
                          }
                        }}
                      />
                    </div>

                    <small>PDF, DOC or DOCX — Maximum 5 MB</small>
                  </div>

                  <div className="form-group">
                    <label htmlFor="coverLetter">Cover Letter</label>
                    <textarea
                      id="coverLetter"
                      name="coverLetter"
                      rows="6"
                      placeholder="Write a short cover letter..."
                    />
                  </div>

                  <div className="form-actions">
                    <Link to="/jobs" className="cancel-button">
                      Cancel
                    </Link>

                    <button
                      type="submit"
                      className="submit-application"
                      disabled={submitting}
                    >
                      {submitting
                        ? "Submitting..."
                        : "Submit Application"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default ApplyJob;
