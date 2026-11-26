import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaUsers,
  FaIndustry,
  FaArrowRight,
} from "react-icons/fa";

import "../styles/companies.css";

function Companies() {
  const [search, setSearch] = useState("");

  const companies = [
    {
      id: "google",
      name: "Google",
      logo: "https://freelogopng.com/images/all_img/1657952440google-logo-png-transparent.png",
      location: "Bangalore",
      industry: "Technology & AI",
      employees: "1,80,000+",
      description:
        "Build innovative products and technologies used by billions of people around the world.",
    },
    {
      id: "microsoft",
      name: "Microsoft",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/3840px-Microsoft_logo.svg.png",
      location: "Hyderabad",
      industry: "Cloud & AI",
      employees: "2,20,000+",
      description:
        "Work with cutting-edge cloud, artificial intelligence and software technologies.",
    },
    {
      id: "amazon",
      name: "Amazon",
      logo: "https://i.pinimg.com/originals/01/ca/da/01cada77a0a7d326d85b7969fe26a728.jpg",
      location: "Bangalore",
      industry: "E-Commerce & Cloud",
      employees: "15,00,000+",
      description:
        "Create customer-focused solutions across e-commerce, cloud and digital services.",
    },
    {
      id: "infosys",
      name: "Infosys",
      logo: "https://static.vecteezy.com/system/resources/previews/024/806/527/large_2x/infosys-logo-transparent-free-png.png",
      location: "Pune",
      industry: "IT Services",
      employees: "3,20,000+",
      description:
        "Join a global technology company delivering digital transformation solutions.",
    },
    {
      id: "tcs",
      name: "TCS",
      logo: "https://images.ctfassets.net/7xz1x21beds9/4cTq1jt8uh8jnBgvWbpKOV/663b48744791bd4e5ca178ae503d4916/Tata_Consultancy_Services_Logo.svg.png?w=1029&h=1029&q=90&fm=png",
      location: "Mumbai",
      industry: "IT Services",
      employees: "6,00,000+",
      description:
        "Build technology solutions for leading organizations across the world.",
    },
    {
      id: "accenture",
      name: "Accenture",
      logo: "https://logosmarcas.net/wp-content/uploads/2020/07/Accenture-Logo.png",
      location: "Bangalore",
      industry: "Technology & Consulting",
      employees: "7,70,000+",
      description:
        "Work on technology, consulting and digital transformation projects.",
    },
  ];

  const filteredCompanies = companies.filter((company) =>
    `${company.name} ${company.industry} ${company.location}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="companies-page">

      {/* ================= HEADER ================= */}

      <section className="companies-header">

        <div className="companies-container">

          <span className="companies-label">
            CAMPUSHIRE
          </span>

          <h1>Explore Top Companies</h1>

          <p>
            Discover leading organizations hiring talented
            students through CampusHire.
          </p>

          {/* Search */}

          <div className="companies-search">

            <FaSearch />

            <input
              type="text"
              placeholder="Search companies, industries or locations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

        </div>

      </section>


      {/* ================= MAIN ================= */}

      <main className="companies-container companies-main">

        <div className="companies-heading">

          <div>
            <h2>Recruiting Companies</h2>

            <p>
              {filteredCompanies.length} companies available
            </p>
          </div>

          <span className="company-count">
            {filteredCompanies.length} Companies
          </span>

        </div>


        {/* ================= COMPANY GRID ================= */}

        <div className="companies-grid">

          {filteredCompanies.length > 0 ? (

            filteredCompanies.map((company) => (

              <article
                className="company-card"
                key={company.id}
              >

                <div className="company-card-top">

                  <div className="company-logo">

                    <img
                      src={company.logo}
                      alt={`${company.name} logo`}
                    />

                  </div>

                  <div className="company-title">

                    <h3>{company.name}</h3>

                    <span>
                      {company.industry}
                    </span>

                  </div>

                </div>


                <p className="company-description">
                  {company.description}
                </p>


                <div className="company-details">

                  <span>
                    <FaMapMarkerAlt />
                    {company.location}
                  </span>

                  <span>
                    <FaUsers />
                    {company.employees}
                  </span>

                  <span>
                    <FaIndustry />
                    {company.industry}
                  </span>

                </div>


                <div className="company-card-footer">

                  <Link
                    to={`/companies/${company.id}`}
                    className="view-company"
                  >
                    View Company
                    <FaArrowRight />
                  </Link>

                </div>

              </article>

            ))

          ) : (

            <div className="no-companies">

              <FaSearch />

              <h3>No Companies Found</h3>

              <p>
                Try searching with a different keyword.
              </p>

            </div>

          )}

        </div>

      </main>

    </div>
  );
}

export default Companies;