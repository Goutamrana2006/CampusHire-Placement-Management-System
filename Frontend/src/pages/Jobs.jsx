import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/jobs.css";
import API_BASE_URL from "../config/api";
const API_URL = `${API_BASE_URL}/jobs`;
const JOBS_PER_PAGE = 6;

function isValidMongoId(id) {
  return /^[a-f\d]{24}$/i.test(String(id || ""));
}

function normalizeJob(job) {
  return {
    ...job,
    id: String(job?._id || ""),
    isDatabaseJob: isValidMongoId(job?._id),
    jobTitle: job?.title || job?.jobTitle || "Untitled Job",
    company: job?.company || "Unknown Company",
    location: job?.location || "Not specified",
    salary: job?.salary || "Not disclosed",
    experience: job?.experience || "Not specified",
    jobType: job?.jobType || "Full-time",
    logo: job?.logo || "",
    posted: job?.createdAt || job?.posted || "",
    skills: Array.isArray(job?.skills) ? job.skills : [],
    description: job?.description || "",
  };
}

function formatPostedDate(dateValue) {
  if (!dateValue) return "Recently posted";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Recently posted";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Jobs() {
  const [apiJobs, setApiJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isMounted = true;

    async function fetchJobs() {
      setLoading(true);
      setApiError("");

      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error(
            `Unable to load jobs. Server returned status ${response.status}.`
          );
        }

        const result = await response.json();

        // Supports either an array response or an object containing jobs.
        const receivedJobs = Array.isArray(result)
          ? result
          : Array.isArray(result?.jobs)
            ? result.jobs
            : Array.isArray(result?.data)
              ? result.data
              : Array.isArray(result?.data?.jobs)
                ? result.data.jobs
                : [];

        // Only accept jobs with real MongoDB document IDs.
        const databaseJobs = receivedJobs
          .filter(
            (job) =>
              isValidMongoId(job?._id) &&
              job?.status !== "Closed"
          )
          .map(normalizeJob);

        if (isMounted) {
          setApiJobs(databaseJobs);

          if (databaseJobs.length === 0) {
            setApiError(
              "No active database jobs were found. Start the backend and add jobs to MongoDB."
            );
          }
        }
      } catch (error) {
        console.error("Error fetching jobs:", error);

        if (isMounted) {
          setApiJobs([]);
          setApiError(
            error.message ||
              "Could not connect to the server. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredJobs = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    const location = locationFilter.trim().toLowerCase();

    return apiJobs.filter((job) => {
      const matchesSearch =
        !search ||
        job.jobTitle.toLowerCase().includes(search) ||
        job.company.toLowerCase().includes(search) ||
        job.skills.some((skill) =>
          String(skill).toLowerCase().includes(search)
        );

      const matchesLocation =
        !location ||
        job.location.toLowerCase().includes(location);

      const matchesJobType =
        jobTypeFilter === "All" ||
        job.jobType.toLowerCase() === jobTypeFilter.toLowerCase();

      return matchesSearch && matchesLocation && matchesJobType;
    });
  }, [apiJobs, searchTerm, locationFilter, jobTypeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredJobs.length / JOBS_PER_PAGE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedJobs = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * JOBS_PER_PAGE;

    return filteredJobs.slice(
      startIndex,
      startIndex + JOBS_PER_PAGE
    );
  }, [filteredJobs, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, locationFilter, jobTypeFilter]);

  function clearFilters() {
    setSearchTerm("");
    setLocationFilter("");
    setJobTypeFilter("All");
    setCurrentPage(1);
  }

  if (loading) {
    return (
      <main className="jobs-page">
        <div className="jobs-container">
          <div className="jobs-loading">
            <div className="jobs-spinner" />
            <h2>Loading jobs...</h2>
            <p>Please wait while we fetch the latest opportunities.</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="jobs-page">
      <div className="jobs-container">
        <header className="jobs-header">
          <p className="jobs-eyebrow">YOUR CAREER STARTS HERE</p>
          <h1>Explore Job Opportunities</h1>
          <p className="jobs-subtitle">
            Discover opportunities, find the right role, and apply for your
            next career move.
          </p>
        </header>

        <section className="jobs-search-panel">
          <div className="jobs-search-field">
            <label htmlFor="job-search">Search jobs</label>
            <input
              id="job-search"
              type="text"
              placeholder="Job title, company, or skill"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="jobs-search-field">
            <label htmlFor="job-location">Location</label>
            <input
              id="job-location"
              type="text"
              placeholder="Enter city or location"
              value={locationFilter}
              onChange={(event) => setLocationFilter(event.target.value)}
            />
          </div>

          <div className="jobs-search-field">
            <label htmlFor="job-type">Job type</label>
            <select
              id="job-type"
              value={jobTypeFilter}
              onChange={(event) => setJobTypeFilter(event.target.value)}
            >
              <option value="All">All job types</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          <button
            type="button"
            className="jobs-clear-button"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </section>

        <section className="jobs-results-section">
          <div className="jobs-results-header">
            <div>
              <h2>Available Positions</h2>
              <p>
                {filteredJobs.length}{" "}
                {filteredJobs.length === 1 ? "job" : "jobs"} found
              </p>
            </div>
          </div>

          {apiError && apiJobs.length === 0 && (
            <div className="jobs-message jobs-error" role="alert">
              <h3>Jobs are currently unavailable</h3>
              <p>{apiError}</p>
              <button
                type="button"
                className="jobs-retry-button"
                onClick={() => window.location.reload()}
              >
                Try Again
              </button>
            </div>
          )}

          {!apiError && filteredJobs.length === 0 && (
            <div className="jobs-message jobs-empty">
              <h3>No matching jobs found</h3>
              <p>Try another search term or clear your filters.</p>
              <button
                type="button"
                className="jobs-retry-button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </div>
          )}

          {paginatedJobs.length > 0 && (
            <div className="jobs-grid">
              {paginatedJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="job-card-top">
                    <div className="job-company-logo">
                      {job.logo ? (
                        <img src={job.logo} alt={`${job.company} logo`} />
                      ) : (
                        <span>
                          {job.company.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <span className="job-type-badge">{job.jobType}</span>
                  </div>

                  <div className="job-card-content">
                    <h3 className="job-card-title">{job.jobTitle}</h3>
                    <p className="job-card-company">{job.company}</p>

                    <div className="job-card-meta">
                      <span>
                        <strong>Location:</strong> {job.location}
                      </span>
                      <span>
                        <strong>Salary:</strong> {job.salary}
                      </span>
                      <span>
                        <strong>Experience:</strong> {job.experience}
                      </span>
                    </div>

                    {job.skills.length > 0 && (
                      <div className="job-card-skills">
                        {job.skills.slice(0, 4).map((skill, index) => (
                          <span key={`${job.id}-skill-${index}`}>
                            {skill}
                          </span>
                        ))}
                        {job.skills.length > 4 && (
                          <span>+{job.skills.length - 4} more</span>
                        )}
                      </div>
                    )}

                    <p className="job-card-posted">
                      Posted: {formatPostedDate(job.posted)}
                    </p>
                  </div>

                  <div className="job-card-actions">
                    <Link
                      to={`/jobs/${encodeURIComponent(job.id)}/apply`}
                      className="apply-button"
                    >
                      Apply Now
                    </Link>

                    <Link
                      to={`/jobs/${encodeURIComponent(job.id)}`}
                      className="view-job-link"
                    >
                      View Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {filteredJobs.length > JOBS_PER_PAGE && (
            <nav className="jobs-pagination" aria-label="Jobs pagination">
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={safeCurrentPage === 1}
              >
                Previous
              </button>

              <span>
                Page {safeCurrentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  )
                }
                disabled={safeCurrentPage === totalPages}
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}