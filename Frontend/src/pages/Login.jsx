
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaArrowRight,
  FaGoogle,
} from "react-icons/fa";

import "../styles/login.css";
import API_BASE_URL from "../config/api";

const API_URL = `${API_BASE_URL}/auth`;

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Invalid email or password."
        );
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      // Store the backend JWT and authenticated user.
      localStorage.setItem("campusHireToken", data.token);
      localStorage.setItem(
        "campusHireCurrentUser",
        JSON.stringify(data.user)
      );

      alert(`Welcome back, ${data.user.name}!`);

     
      // Redirect according to the role returned by the backend.
      if (data.user.role === "Admin") {
        navigate("/admin-dashboard");
      } else if (data.user.role === "Recruiter") {
        navigate("/recruiter-dashboard");
      } else if (data.user.role === "TPO") {
        navigate("/tpo-dashboard");
      } else if (data.user.role === "Student") {
        navigate("/student-dashboard");
      } else {
        localStorage.removeItem("campusHireToken");
        localStorage.removeItem("campusHireCurrentUser");
        throw new Error(
          "Unknown user role. Please contact the administrator."
        );
      }

    } catch (error) {
      alert(
        error.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-info">
          <div className="login-brand">
            Campus<span>Hire</span>
          </div>

          <h1>
            Welcome
            <br />
            <span>Back!</span>
          </h1>

          <p>
            Sign in to continue your placement journey
            and discover exciting career opportunities.
          </p>

          <div className="login-benefits">
            <div className="login-benefit">
              <span>✓</span>
              <p>Find the latest job opportunities</p>
            </div>

            <div className="login-benefit">
              <span>✓</span>
              <p>Track your applications</p>
            </div>

            <div className="login-benefit">
              <span>✓</span>
              <p>Manage interviews and results</p>
            </div>
          </div>
        </div>

        <div className="login-card">
          <div className="login-header">
            <h2>Sign In</h2>
            <p>Enter your credentials to access your account.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>

              <div className="input-wrapper">
                <FaEnvelope className="input-icon" />

                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div className="password-label">
                <label htmlFor="password">Password</label>

                <Link to="/forgot-password">
                  Forgot Password?
                </Link>
              </div>

              <div className="input-wrapper">
                <FaLock className="input-icon" />

                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  className="password-input"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember-me">
                <input type="checkbox" name="remember" />
                <span>Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              <span>{loading ? "Signing In..." : "Sign In"}</span>
              {!loading && <FaArrowRight />}
            </button>
          </form>

          <div className="login-divider">
            <span>OR</span>
          </div>

          <button
            type="button"
            className="google-login"
            onClick={() =>
              alert("Google login will be connected later.")
            }
          >
            <FaGoogle />
            <span>Continue with Google</span>
          </button>

          <p className="register-text">
            Don't have an account?
            <Link to="/register">Create Account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
