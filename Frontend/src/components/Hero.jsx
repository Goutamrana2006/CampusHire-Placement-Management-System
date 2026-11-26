import React from "react";
import { Link } from "react-router-dom";
import { FaGraduationCap, FaBriefcase } from "react-icons/fa";

function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-container">

        <div className="hero-content">

          <div className="hero-badge">
            <FaGraduationCap />
            <span>Smart Campus Placement Platform</span>
          </div>

          <h1>
            Build Your Career
            <span> With CampusHire</span>
          </h1>

          <p>
            Connect talented students with leading companies,
            discover exciting opportunities, and manage your
            entire placement journey in one platform.
          </p>

          <div className="hero-buttons">
            <Link to="/jobs" className="hero-btn primary">
              Explore Jobs
            </Link>

            <Link to="/register" className="hero-btn secondary">
              Get Started
            </Link>
          </div>

          <div className="hero-stats">

            <div className="hero-stat">
              <strong>500+</strong>
              <span>Students</span>
            </div>

            <div className="hero-stat">
              <strong>100+</strong>
              <span>Companies</span>
            </div>

            <div className="hero-stat">
              <strong>250+</strong>
              <span>Jobs</span>
            </div>

          </div>

        </div>

        <div className="hero-visual">

          <div className="hero-card">

            <div className="hero-card-icon">
              <FaBriefcase />
            </div>

            <h2>Find Your Dream Job</h2>

            <p>
              Discover placement opportunities from
              top companies.
            </p>

            <div className="hero-progress">
              <span></span>
            </div>

            <small>
              Placement opportunities available
            </small>

          </div>

        </div>

      </div>
    </section>
  );
}

export default Hero;