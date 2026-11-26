
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaEnvelope,
  FaArrowLeft,
  FaKey,
  FaUserGraduate,
  FaUserTie,
  FaUniversity,
  FaLock,
} from "react-icons/fa";

import "../styles/forgotpassword.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const accountTypes = [
  {
    value: "Student",
    label: "Student",
    description: "Student account",
    icon: <FaUserGraduate />,
  },
  {
    value: "Recruiter",
    label: "Recruiter",
    description: "Recruiter account",
    icon: <FaUserTie />,
  },
  {
    value: "TPO",
    label: "TPO",
    description: "Training & Placement Officer",
    icon: <FaUniversity />,
  },
];

function ForgotPassword() {
  const [accountType, setAccountType] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!accountType) {
      setError("Please select your account type.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/password-reset/request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            accountType,
          }),
        }
      );

      const data = await response.json();

     if (!response.ok || !data.success) {
  setError(
    data.message || "Unable to request an OTP."
  );
  return;
}

      setMessage(
        "OTP has been sent to your registered email address. Please check your inbox."
      );
      setStep(2);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit OTP from your email.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must contain 8–128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/password-reset/confirm`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            accountType,
            otp,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Password reset failed."
        );
      }

      setMessage(
        "Password reset successfully. You can now log in with your new password."
      );
      setStep(3);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage("");
    setError("");
  };

  return (
    <div className="forgot-page">
      <div className="forgot-card">
        <div className="forgot-icon">
          <FaKey />
        </div>

        <div className="forgot-header">
          <h1>
            {step === 3
              ? "Password Reset Complete"
              : "Forgot Password?"}
          </h1>

          <p>
            {step === 1 &&
              "Select your account type and enter your registered email."}
            {step === 2 &&
              "Enter the OTP sent to your registered email and choose a new password."}
            {step === 3 &&
              "Your password has been updated successfully."}
          </p>
        </div>

        {error && (
          <div className="forgot-alert error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="forgot-alert success" role="status">
            {message}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleRequestOtp}>
            <div className="forgot-form-group">
              <label>Account Type</label>

              <div className="account-type-options">
                {accountTypes.map((account) => (
                  <label
                    key={account.value}
                    className={`account-type-option ${
                      accountType === account.value
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={account.value}
                      checked={accountType === account.value}
                      onChange={(e) => {
                        setAccountType(e.target.value);
                        setError("");
                        setMessage("");
                      }}
                      required
                    />

                    <span className="account-type-icon">
                      {account.icon}
                    </span>

                    <span className="account-type-text">
                      <strong>{account.label}</strong>
                      <small>{account.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {accountType && (
              <div className="email-section">
                <div className="forgot-form-group">
                  <label htmlFor="forgot-email">
                    Registered Email Address
                  </label>

                  <div className="forgot-input-wrapper">
                    <FaEnvelope className="forgot-input-icon" />

                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="forgot-button"
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send OTP"}
                </button>
              </div>
            )}
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleConfirmReset}>
            <div className="forgot-form-group">
              <label htmlFor="reset-email">Account Email</label>

              <div className="forgot-input-wrapper">
                <FaEnvelope className="forgot-input-icon" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  readOnly
                />
              </div>
            </div>

            <div className="forgot-form-group">
              <label htmlFor="reset-otp">Six-Digit OTP</label>

              <input
                id="reset-otp"
                className="forgot-plain-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
              />
            </div>

            <div className="forgot-form-group">
              <label htmlFor="new-password">New Password</label>

              <div className="forgot-input-wrapper">
                <FaLock className="forgot-input-icon" />
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="forgot-form-group">
              <label htmlFor="confirm-password">
                Confirm New Password
              </label>

              <div className="forgot-input-wrapper">
                <FaLock className="forgot-input-icon" />
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="forgot-button"
              disabled={loading}
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>

            <button
              type="button"
              className="forgot-secondary-button"
              onClick={resetForm}
              disabled={loading}
            >
              Start Over
            </button>
          </form>
        )}

        {step === 3 && (
          <Link to="/login" className="forgot-button forgot-login-button">
            Go to Login
          </Link>
        )}

        {step !== 3 && (
          <Link to="/login" className="back-login">
            <FaArrowLeft />
            Back to Login
          </Link>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;
