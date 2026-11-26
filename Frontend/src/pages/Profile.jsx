import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaGraduationCap,
  FaCode,
  FaEdit,
  FaDownload,
} from "react-icons/fa";

import "../styles/profile.css";

function Profile() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("campusHireCurrentUser")
      ) || null;
    } catch {
      return null;
    }
  });

  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState(() => ({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    location: user?.location || "India",
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();

    if (!user) return;

    const updatedUser = {
      ...user,
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      location: formData.location.trim(),
    };

    if (!updatedUser.name || !updatedUser.email) {
      alert("Name and email are required.");
      return;
    }

    // Update the logged-in user
    localStorage.setItem(
      "campusHireCurrentUser",
      JSON.stringify(updatedUser)
    );

    // Update the registered user record as well
    const users = JSON.parse(
      localStorage.getItem("campusHireUsers") || "[]"
    );

    const updatedUsers = users.map((item) =>
      item.id === user.id
        ? { ...item, ...updatedUser }
        : item
    );

    localStorage.setItem(
      "campusHireUsers",
      JSON.stringify(updatedUsers)
    );

    setUser(updatedUser);
    setFormData({
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      location: updatedUser.location,
    });

    setIsEditing(false);
    alert("Profile updated successfully!");
  };

  if (!user) {
    return (
      <div className="profile-page">
        <main className="profile-container profile-main">
          <section className="profile-card">
            <h2>Please log in to view your profile.</h2>
            <Link to="/login">Go to Login</Link>
          </section>
        </main>
      </div>
    );
  }

  const role = String(user.role || "Student").toLowerCase();

  const roleLabel = {
    student: "Student",
    tpo: "Training and Placement Officer (TPO)",
    recruiter: "Recruiter",
  }[role] || user.role;

  const isStudent = role === "student";

  return (
    <div className="profile-page">
      {/* PROFILE HEADER */}
      <section className="profile-header">
        <div className="profile-container">
          <div className="profile-cover">
  <div className="profile-avatar">
  {user.profilePhoto ? (
    <img
      src={user.profilePhoto}
      alt={`${user.name || "Student"} profile`}
      className="profile-avatar-image"
    />
  ) : (
    <FaUser />
  )}
</div>

{isStudent && (
  <label className="profile-photo-edit">
    Change Photo
    <input
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
          alert("Please select an image file.");
          e.target.value = "";
          return;
        }

        if (file.size > 2 * 1024 * 1024) {
          alert("Please choose an image smaller than 2 MB.");
          e.target.value = "";
          return;
        }

        const reader = new FileReader();

        reader.onload = () => {
          const updatedUser = {
            ...user,
            profilePhoto: reader.result,
          };

          localStorage.setItem(
            "campusHireCurrentUser",
            JSON.stringify(updatedUser)
          );

          const users = JSON.parse(
            localStorage.getItem("campusHireUsers") || "[]"
          );

          localStorage.setItem(
            "campusHireUsers",
            JSON.stringify(
              users.map((item) =>
                item.id === user.id
                  ? { ...item, profilePhoto: reader.result }
                  : item
              )
            )
          );

          setUser(updatedUser);
        };

        reader.readAsDataURL(file);
        e.target.value = "";
      }}
    />
  </label>
)}

            <div className="profile-heading">
              <h1>{user.name}</h1>

              <p>
                <FaGraduationCap />
                {roleLabel}
              </p>

              <span>{user.organization || (
                isStudent
                  ? "Ravenshaw University, Cuttack"
                  : "CampusHire"
              )}</span>
            </div>

            <button
              type="button"
              className="profile-edit-btn"
              onClick={() => setIsEditing((prev) => !prev)}
            >
              <FaEdit />
              {isEditing ? "Cancel Edit" : "Edit Profile"}
            </button>
          </div>
        </div>
      </section>

      {/* PROFILE CONTENT */}
      <main className="profile-container profile-main">
        <div className="profile-grid">
          {/* PERSONAL INFORMATION */}
          <section className="profile-card">
            <div className="profile-card-title">
              <h2>Personal Information</h2>
              <FaUser />
            </div>

            {isEditing ? (
              <form onSubmit={handleSave}>
                <div className="profile-info-grid">
                  <div className="profile-info">
                    <label htmlFor="profile-name">Full Name</label>
                    <input
                      id="profile-name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="profile-info">
                    <label htmlFor="profile-email">Email Address</label>
                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="profile-info">
                    <label htmlFor="profile-phone">Phone Number</label>
                    <input
                      id="profile-phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="profile-info">
                    <label htmlFor="profile-location">Location</label>
                    <input
                      id="profile-location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <button type="submit" className="profile-edit-btn">
                  Save Changes
                </button>
              </form>
            ) : (
              <div className="profile-info-grid">
                <div className="profile-info">
                  <span>Full Name</span>
                  <strong>{user.name || "Not provided"}</strong>
                </div>

                <div className="profile-info">
                  <span>Email Address</span>
                  <strong>{user.email || "Not provided"}</strong>
                </div>

                <div className="profile-info">
                  <span>Phone Number</span>
                  <strong>{user.phone || "Not provided"}</strong>
                </div>

                <div className="profile-info">
                  <span>Location</span>
                  <strong>{user.location || "India"}</strong>
                </div>
              </div>
            )}
          </section>

          {/* STUDENT EDUCATION */}
          {isStudent && (
            <section className="profile-card">
              <div className="profile-card-title">
                <h2>Education</h2>
                <FaGraduationCap />
              </div>

              <div className="education-item">
                <div className="education-icon">
                  <FaGraduationCap />
                </div>

                <div>
                  <h3>Bachelor of Computer Applications</h3>
                  <p>Ravenshaw University, Cuttack</p>
                  <span>2024 – 2027</span>
                </div>
              </div>
            </section>
          )}

          {/* STUDENT TECHNICAL SKILLS */}
          {isStudent && (
            <section className="profile-card">
              <div className="profile-card-title">
                <h2>Technical Skills</h2>
                <FaCode />
              </div>

              <div className="skills-list">
                <span>HTML</span>
                <span>CSS</span>
                <span>JavaScript</span>
                <span>React</span>
                <span>Node.js</span>
                <span>Express.js</span>
                <span>MongoDB</span>
                <span>Java</span>
                <span>Python</span>
                <span>SQL</span>
              </div>
            </section>
          )}

          {/* RESUME: STUDENTS ONLY */}
          {isStudent && (
            <section className="profile-card resume-card">
              <div>
                <h2>Resume</h2>
                <p>
                  Keep your resume updated to improve your chances
                  of getting shortlisted.
                </p>
              </div>

              <a
                href="/Goutam_Rana_Resume.pdf"
                download="Goutam_Rana_Resume.pdf"
                className="resume-btn"
              >
                <FaDownload />
                Download Resume
              </a>
            </section>
          )}

          {/* QUICK LINKS */}
          <section className="profile-card quick-links">
            <h2>Quick Links</h2>

            <div>
              {isStudent && (
                <>
                  <Link to="/applications">My Applications</Link>
                  <Link to="/jobs">Browse Jobs</Link>
                </>
              )}

              {role === "recruiter" && (
                <Link to="/recruiter-dashboard">
                  Recruiter Dashboard
                </Link>
              )}

              {role === "tpo" && (
                <Link to="/tpo-dashboard">
                  TPO Dashboard
                </Link>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Profile;