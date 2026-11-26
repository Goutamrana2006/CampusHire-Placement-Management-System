import React from "react";
import { Link } from "react-router-dom";
import {
  FaBuilding,
  FaMapMarkerAlt,
  FaUsers,
} from "react-icons/fa";

function CompanyCard({
  company = {},
}) {
  const {
    id,
    _id,
    name = "Company Name",
    logo,
    location = "India",
    industry = "Technology",
    employees = "N/A",
    description =
      "Explore career opportunities with this company.",
  } = company;

  const companyId = _id || id;

  return (
    <div className="company-card">

      {/* Company Header */}
      <div className="company-card-header">

        <div className="company-logo">
          {logo ? (
            <img
              src={logo}
              alt={`${name} logo`}
            />
          ) : (
            <FaBuilding />
          )}
        </div>

        <div className="company-card-title">
          <h3>{name}</h3>
          <span>{industry}</span>
        </div>

      </div>

      {/* Description */}
      <p className="company-description">
        {description}
      </p>

      {/* Company Information */}
      <div className="company-info">

        <div>
          <FaMapMarkerAlt />
          <span>{location}</span>
        </div>

        <div>
          <FaUsers />
          <span>{employees} employees</span>
        </div>

      </div>

      {/* Button */}
      {companyId ? (
        <Link
          to={`/companies/${companyId}`}
          className="company-card-button"
        >
          View Company
        </Link>
      ) : (
        <Link
          to="/companies"
          className="company-card-button"
        >
          View Companies
        </Link>
      )}

    </div>
  );
}

export default CompanyCard;