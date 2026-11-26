import React from "react";
import { Link } from "react-router-dom";
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPhone,
} from "react-icons/fa";

function Footer() {
  return (
    <footer className="footer">

      {/* ================= FOOTER MAIN ================= */}

      <div className="footer-container">

        {/* Brand */}

        <div className="footer-column footer-brand">

          <Link to="/" className="footer-logo">
            Campus<span>Hire</span>
          </Link>

          <p>
            Connecting talented students with leading
            companies and creating better career
            opportunities through technology.
          </p>

          <div className="footer-socials">

            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <FaGithub />
            </a>

            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <FaLinkedin />
            </a>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <FaInstagram />
            </a>

          </div>

        </div>


        {/* Quick Links */}

        <div className="footer-column">

          <h3>Quick Links</h3>

          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>

            <li>
              <Link to="/jobs">Jobs</Link>
            </li>

            <li>
              <Link to="/companies">Companies</Link>
            </li>

            <li>
              <Link to="/about">About Us</Link>
            </li>

            <li>
              <Link to="/contact">Contact</Link>
            </li>
          </ul>

        </div>


        {/* Student */}

        <div className="footer-column">

          <h3>For Students</h3>

          <ul>
            <li>
              <Link to="/register">Create Account</Link>
            </li>

            <li>
              <Link to="/jobs">Find Jobs</Link>
            </li>

            <li>
              <Link to="/companies">Explore Companies</Link>
            </li>

            <li>
              <Link to="/applications">
                My Applications
              </Link>
            </li>

            <li>
              <Link to="/interviews">
                Interviews
              </Link>
            </li>
          </ul>

        </div>


        {/* Contact */}

        <div className="footer-column">

          <h3>Contact Us</h3>

          <div className="footer-contact">

            <div>
              <FaEnvelope />
              <span>
                support@campushire.com
              </span>
            </div>

            <div>
              <FaPhone />
              <span>
                +91 7979041617
              </span>
            </div>

            <div>
              <FaMapMarkerAlt />
              <span>
                Kataka, Odisha, India
              </span>
            </div>

          </div>

        </div>

      </div>


      {/* ================= FOOTER BOTTOM ================= */}

      <div className="footer-bottom">

        <p>
          © {new Date().getFullYear()} CampusHire.
          All rights reserved.
        </p>

        <div className="footer-bottom-links">

          <Link to="/privacy">
            Privacy Policy
          </Link>

          <Link to="/terms">
            Terms & Conditions
          </Link>

        </div>

      </div>

    </footer>
  );
}

export default Footer;