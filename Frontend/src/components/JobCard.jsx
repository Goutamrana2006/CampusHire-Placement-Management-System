import { Link } from "react-router-dom";
import {
  FaBriefcase,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaClock,
  FaBuilding,
} from "react-icons/fa";

function isValidMongoId(id) {
  return /^[a-f\d]{24}$/i.test(String(id || ""));
}

function JobCard({
  id,
  _id,
  company = "Company Name",
  logo,
  jobTitle = "Software Developer",
  location = "India",
  salary = "Not specified",
  experience = "Fresher",
  jobType = "Full Time",
  posted = "Recently",
  isDatabaseJob = false,
}) {
  const jobId = String(_id || id || "");
  const canApply = Boolean(
    isDatabaseJob && isValidMongoId(jobId)
  );

  return (
    <article className="job-card">
      <div className="job-card-header">
        <div className="job-company-logo">
          {logo ? (
            <img src={logo} alt={`${company} logo`} />
          ) : (
            <FaBuilding />
          )}
        </div>

        <div className="job-card-title">
          <h3>{jobTitle}</h3>
          <p>{company}</p>
        </div>
      </div>

      <div className="job-details">
        <div className="job-detail">
          <FaMapMarkerAlt />
          <span>{location}</span>
        </div>

        <div className="job-detail">
          <FaMoneyBillWave />
          <span>{salary}</span>
        </div>

        <div className="job-detail">
          <FaBriefcase />
          <span>{experience}</span>
        </div>

        <div className="job-detail">
          <FaClock />
          <span>{jobType}</span>
        </div>
      </div>

      <div className="job-card-footer">
        <span className="job-posted">Posted {posted}</span>

        {canApply ? (
          <Link
            to={`/jobs/${encodeURIComponent(jobId)}/apply`}
            className="job-apply-button"
          >
            Apply Now
          </Link>
        ) : (
          <span
            className="job-apply-button job-apply-button-disabled"
            aria-disabled="true"
          >
            Demo Job
          </span>
        )}
      </div>
    </article>
  );
}

export default JobCard;
