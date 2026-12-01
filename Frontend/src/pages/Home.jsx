import React, { useEffect, useState } from "react";

import Hero from "../components/Hero";
import SearchBar from "../components/SearchBar";
import CompanyCard from "../components/CompanyCard";
import JobCard from "../components/JobCard";

import "../styles/hero.css";
import "../styles/searchbar.css";
import "../styles/companycard.css";
import "../styles/jobcard.css";
import "../styles/features.css";
import "../styles/home.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;

const companies = [
  {
    id: "google",
    name: "Google",
    logo: "https://freelogopng.com/images/all_img/1657952440google-logo-png-transparent.png",
    location: "Bangalore",
    industry: "Software",
    employees: "1,80,000",
    description: "Join Google and build products used by billions.",
  },
  {
    id: "microsoft",
    name: "Microsoft",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/3840px-Microsoft_logo.svg.png",
    location: "Hyderabad",
    industry: "Cloud & AI",
    employees: "2,20,000",
    description: "Work on innovative cloud and AI technologies.",
  },
  {
    id: "amazon",
    name: "Amazon",
    logo: "https://i.pinimg.com/originals/01/ca/da/01cada77a0a7d326d85b7969fe26a728.jpg",
    location: "Bangalore",
    industry: "E-Commerce",
    employees: "15,00,000",
    description: "Create customer-focused solutions at Amazon.",
  },
];

function extractJobs(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.jobs)) return data.jobs;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.data?.jobs)) return data.data.jobs;
  return [];
}

function normalizeJob(job) {
  return {
    ...job,
    id: String(job._id || job.id || ""),
    jobTitle: job.title || job.jobTitle || "Software Developer",
    company:
      typeof job.company === "object"
        ? job.company?.name || job.company?.companyName || "Company"
        : job.company || job.companyName || "Company",
    salary: job.salary || "Not specified",
    location: job.location || "India",
    experience: job.experience || "Fresher",
    jobType: job.jobType || job.type || "Full Time",
    posted: job.posted || "Recently",
  };
}

function Home() {
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadJobs() {
      try {
        setLoadingJobs(true);
        setJobsError("");

        const response = await fetch(`${API_URL}/jobs`, {
          signal: controller.signal,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || data.error || "Unable to load jobs."
          );
        }

        const normalizedJobs = extractJobs(data)
          .map(normalizeJob)
          .filter((job) => job.id);

        setJobs(normalizedJobs);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Unable to load homepage jobs:", error);
          setJobsError(error.message || "Unable to load jobs.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingJobs(false);
        }
      }
    }

    loadJobs();

    return () => controller.abort();
  }, []);

  return (
    <main className="home-page">
      <Hero />

      <section className="search-section">
        <h2>Find Your Dream Opportunity</h2>
        <SearchBar placeholder="Search Companies, Jobs, Skills..." />
      </section>

      <section className="company-section">
        <h2>Top Recruiting Companies</h2>

        <div className="company-grid">
          {companies.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </div>
      </section>

      <section className="jobs-section">
        <h2>Latest Job Openings</h2>

        {loadingJobs ? (
          <p>Loading available jobs...</p>
        ) : jobsError ? (
          <p role="alert">{jobsError}</p>
        ) : jobs.length === 0 ? (
          <p>No active jobs are available right now.</p>
        ) : (
          <div className="jobs-grid">
            {jobs.slice(0, 6).map((job) => (
              <JobCard key={job.id} {...job} />
            ))}
          </div>
        )}
      </section>

      <section className="features-section">
        <h2>Why CampusHire?</h2>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🎓</div>
            <h3>Student Portal</h3>
            <p>
              Create your profile and apply to placement opportunities
              from top companies.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💼</div>
            <h3>Recruiters</h3>
            <p>
              Connect with talented students and hire the right
              candidates for your organization.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Placement Analytics</h3>
            <p>
              Track applications, interviews, selections and overall
              placement performance.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🔒</div>
            <h3>Secure Platform</h3>
            <p>
              Role-based access and secure authentication keep your
              placement data protected.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;
