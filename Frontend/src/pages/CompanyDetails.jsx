import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaMapMarkerAlt,
  FaUsers,
  FaGlobe,
  FaBriefcase,
  FaArrowLeft,
  FaArrowRight,
} from "react-icons/fa";

import "../styles/company-details.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;

const companies = {
  google: {
    name: "Google",
    logo: "https://freelogopng.com/images/all_img/1657952440google-logo-png-transparent.png",
    location: "Bangalore, India",
    industry: "Technology & AI",
    employees: "1,80,000+",
    website: "www.google.com",
    description:
      "Google is a global technology company focused on organizing the world's information and making it universally accessible and useful.",
    about:
      "At Google, students and professionals get opportunities to work on innovative products, artificial intelligence, cloud computing and technologies used by millions of people.",
  },
  microsoft: {
    name: "Microsoft",
    logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/3840px-Microsoft_logo.svg.png",
    location: "Hyderabad, India",
    industry: "Cloud & AI",
    employees: "2,20,000+",
    website: "www.microsoft.com",
    description:
      "Microsoft develops software, cloud services, devices and artificial intelligence solutions.",
    about:
      "Microsoft provides opportunities to work with modern technologies including Azure, AI, software engineering and enterprise solutions.",
  },
  amazon: {
    name: "Amazon",
    logo: "https://i.pinimg.com/originals/01/ca/da/01cada77a0a7d326d85b7969fe26a728.jpg",
    location: "Bangalore, India",
    industry: "E-Commerce & Cloud",
    employees: "15,00,000+",
    website: "www.amazon.com",
    description:
      "Amazon is a global technology and e-commerce company focused on customer experience and innovation.",
    about:
      "Amazon offers career opportunities across software development, cloud computing, data science and many other technology areas.",
  },
  infosys: {
    name: "Infosys",
    logo: "https://static.vecteezy.com/system/resources/previews/024/806/527/large_2x/infosys-logo-transparent-free-png.png",
    location: "Pune, India",
    industry: "IT Services",
    employees: "3,20,000+",
    website: "www.infosys.com",
    description:
      "Infosys is a global leader in next-generation digital services and consulting.",
    about:
      "Infosys provides technology careers for graduates and experienced professionals across software development, consulting and digital transformation.",
  },
  tcs: {
    name: "TCS",
    logo: "https://images.ctfassets.net/7xz1x21beds9/4cTq1jt8uh8jnBgvWbpKOV/663b48744791bd4e5ca178ae503d4916/Tata_Consultancy_Services_Logo.svg.png?w=1029&h=1029&q=90&fm=png",
    location: "Mumbai, India",
    industry: "IT Services",
    employees: "6,00,000+",
    website: "www.tcs.com",
    description:
      "Tata Consultancy Services is a global IT services, consulting and business solutions organization.",
    about:
      "TCS provides opportunities for students and professionals to work on large-scale technology and digital transformation projects.",
  },
  accenture: {
    name: "Accenture",
    logo: "https://logosmarcas.net/wp-content/uploads/2020/07/Accenture-Logo.png",
    location: "Bangalore, India",
    industry: "Technology & Consulting",
    employees: "7,70,000+",
    website: "www.accenture.com",
    description:
      "Accenture is a global professional services company with expertise in digital, cloud and security.",
    about:
      "Accenture offers technology and consulting careers where employees work with organizations to solve complex business and technology challenges.",
  },
};

function extractJobs(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.jobs)) return data.jobs;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.jobs)) return data.data.jobs;
  return [];
}

function normalizeCompanyName(value) {
  if (typeof value === "object" && value !== null) {
    value = value.name || value.companyName || "";
  }

  return String(value || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeJob(job) {
  const companyName =
    typeof job.company === "object" && job.company !== null
      ? job.company.name || job.company.companyName || ""
      : job.company || job.companyName || "";

  return {
    ...job,
    id: String(job._id || job.id || ""),
    title: job.title || job.jobTitle || "Job Opportunity",
    companyName: String(companyName).trim(),
    location: job.location || "India",
    salary: job.salary || "Not disclosed",
    experience: job.experience || "Fresher",
  };
}

function matchesCompany(jobCompany, selectedCompany) {
  const jobName = normalizeCompanyName(jobCompany);
  const selectedName = normalizeCompanyName(selectedCompany);

  if (!jobName || !selectedName) return false;

  // Exact match
  if (jobName === selectedName) return true;

  // Match company names with an additional suffix, such as "Microsoft India".
  // Avoid broad substring matching that could match unrelated companies.
  return (
    jobName.startsWith(`${selectedName} `) ||
    selectedName.startsWith(`${jobName} `)
  );
}

function CompanyDetails() {
  const { id } = useParams();

  const company = companies[String(id || "").toLowerCase()];

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadJobs() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/jobs`, {
          signal: controller.signal,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message ||
              data.error ||
              "Unable to load company jobs."
          );
        }

        const normalizedJobs = extractJobs(data)
          .filter((job) => job && typeof job === "object")
          .map(normalizeJob)
          .filter((job) => job.id);

        if (!controller.signal.aborted) {
          setJobs(normalizedJobs);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Unable to load company jobs:", err);

          if (!controller.signal.aborted) {
            setError(err.message || "Unable to load company jobs.");
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => controller.abort();
  }, []);

  const companyJobs = useMemo(() => {
    if (!company) return [];

    return jobs.filter((job) =>
      matchesCompany(job.companyName, company.name)
    );
  }, [jobs, company]);

  if (!company) {
    return (
      <main className="company-details-container company-details-main">
        <section className="company-about">
          <h1>Company Not Found</h1>
          <p>The requested company could not be found.</p>

          <Link to="/companies" className="back-companies">
            <FaArrowLeft /> Back to Companies
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className="company-details-page">
      <section className="company-details-hero">
        <div className="company-details-container">
          <Link to="/companies" className="back-companies">
            <FaArrowLeft /> Back to Companies
          </Link>

          <div className="company-profile">
            <div className="company-details-logo">
              <img src={company.logo} alt={`${company.name} logo`} />
            </div>

            <div className="company-profile-content">
              <span>RECRUITING COMPANY</span>
              <h1>{company.name}</h1>
              <p>{company.description}</p>
            </div>
          </div>
        </div>
      </section>

      <main className="company-details-container company-details-main">
        <div className="company-info-grid">
          <div className="company-info-item">
            <FaMapMarkerAlt />
            <div>
              <span>Location</span>
              <strong>{company.location}</strong>
            </div>
          </div>

          <div className="company-info-item">
            <FaBriefcase />
            <div>
              <span>Industry</span>
              <strong>{company.industry}</strong>
            </div>
          </div>

          <div className="company-info-item">
            <FaUsers />
            <div>
              <span>Employees</span>
              <strong>{company.employees}</strong>
            </div>
          </div>

          <div className="company-info-item">
            <FaGlobe />
            <div>
              <span>Website</span>
              <strong>{company.website}</strong>
            </div>
          </div>
        </div>

        <section className="company-about">
          <div className="company-about-content">
            <span className="section-label">ABOUT COMPANY</span>
            <h2>About {company.name}</h2>
            <p>{company.about}</p>
          </div>
        </section>

        <section className="company-jobs">
          <div className="company-jobs-heading">
            <div>
              <span className="section-label">CAREER OPPORTUNITIES</span>
              <h2>Open Positions</h2>
            </div>

            <span className="open-jobs-count">
              {loading ? "Loading..." : `${companyJobs.length} Jobs`}
            </span>
          </div>

          {loading ? (
            <p>Loading open positions...</p>
          ) : error ? (
            <div>
              <p role="alert">{error}</p>
              <button type="button" onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          ) : companyJobs.length === 0 ? (
            <p>
              There are currently no active database-listed jobs for{" "}
              {company.name}. Please check back later or browse all available
              jobs.
            </p>
          ) : (
            <div className="company-jobs-list">
              {companyJobs.map((job) => (
                <article className="company-job-card" key={job.id}>
                  <div className="company-job-icon">
                    <FaBriefcase />
                  </div>

                  <div className="company-job-info">
                    <h3>{job.title}</h3>

                    <div className="company-job-meta">
                      <span>
                        <FaMapMarkerAlt /> {job.location}
                      </span>

                      <span>{job.salary}</span>
                      <span>{job.experience}</span>
                    </div>
                  </div>

                  <Link
                    to={`/jobs/${encodeURIComponent(job.id)}/apply`}
                    className="company-job-apply"
                  >
                    Apply Now <FaArrowRight />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default CompanyDetails;
