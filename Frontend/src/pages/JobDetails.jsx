import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./JobDetails.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/jobs`;

function JobDetails() {
  const { id } = useParams();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchJob() {
      setLoading(true);
      setError("");
      setJob(null);

      try {
        if (!/^[a-f\d]{24}$/i.test(String(id || ""))) {
          throw new Error(
            "This job does not have a valid database ID. Demo jobs do not have a details page."
          );
        }

        const response = await fetch(
          `${API_URL}/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || `Unable to load job (HTTP ${response.status}).`
          );
        }

        const fetchedJob = data.job || data;

        if (!fetchedJob || !(fetchedJob._id || fetchedJob.id)) {
          throw new Error("The requested job was not found.");
        }

        setJob(fetchedJob);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Failed to load job details:", err);
          setError(err.message || "Unable to load job details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchJob();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="job-details-page">
        <p className="job-details-message">Loading job details...</p>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="job-details-page">
        <section className="job-details-error">
          <h1>Job Details Unavailable</h1>
          <p>{error || "This job could not be found."}</p>
          <Link to="/jobs" className="job-details-back">
            Back to Jobs
          </Link>
        </section>
      </main>
    );
  }

  const title = job.title || job.jobTitle || "Untitled Position";

  return (
    <main className="job-details-page">
      <Link to="/jobs" className="job-details-back">
        ← Back to Jobs
      </Link>

      <article className="job-details-card">
        <header className="job-details-header">
          <div className="job-details-logo">
            {job.logo ? (
              <img src={job.logo} alt={`${job.company || "Company"} logo`} />
            ) : (
              <span>
                {String(job.company || "J").charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div>
            <h1>{title}</h1>
            <p className="job-details-company">
              {job.company || "Company not specified"}
            </p>
            <p className="job-details-location">
              📍 {job.location || "Location not specified"}
            </p>
          </div>
        </header>

        <section className="job-details-info">
          <div>
            <span>Salary</span>
            <strong>{job.salary || "Not disclosed"}</strong>
          </div>
          <div>
            <span>Experience</span>
            <strong>{job.experience || "Not specified"}</strong>
          </div>
          <div>
            <span>Job Type</span>
            <strong>{job.jobType || "Not specified"}</strong>
          </div>
          <div>
            <span>Location</span>
            <strong>{job.location || "Not specified"}</strong>
          </div>
        </section>

        <section className="job-details-section">
          <h2>Job Description</h2>
          <p>
            {job.description ||
              "No job description has been provided by the employer yet."}
          </p>
        </section>

        <section className="job-details-section">
          <h2>Required Skills</h2>
          {Array.isArray(job.skills) && job.skills.length > 0 ? (
            <div className="job-details-skills">
              {job.skills.map((skill, index) => (
                <span key={`${skill}-${index}`}>{skill}</span>
              ))}
            </div>
          ) : (
            <p>Specific skills have not been listed.</p>
          )}
        </section>

        <section className="job-details-section">
          <h2>About the Opportunity</h2>
          <p>
            Review the job requirements and application details before
            applying. Confirm that your profile and resume are up to date.
          </p>
        </section>

        <div className="job-details-actions">
          <Link to={`/jobs/${encodeURIComponent(String(job._id || job.id))}/apply`}>
            Apply Now
          </Link>
        </div>
      </article>
    </main>
  );
}

export default JobDetails;
