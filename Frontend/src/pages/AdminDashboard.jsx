
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/adminDashboard.css";
import API_BASE_URL from "../config/api";
const API_URL = API_BASE_URL;
const ROLES = ["Student", "Recruiter", "TPO", "Admin"];

const EMPTY_TPO_FORM = {
  name: "",
  email: "",
  password: "",
  phone: "",
  organization: "",
};

const EMPTY_PAGINATION = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

const EMPTY_EDIT_FORM = {
  name: "",
  email: "",
  phone: "",
  location: "",
  organization: "",
};

function AdminDashboard() {
  const navigate = useNavigate();

  // Admin and TPO state
  const [user, setUser] = useState(null);
  const [tpos, setTpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_TPO_FORM);

  // User listing state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [userRole, setUserRole] = useState("All");
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] =
    useState(EMPTY_PAGINATION);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  // User action modal state
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalType, setModalType] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM);
  const [newRole, setNewRole] = useState("Student");

  const getToken = () =>
    localStorage.getItem("campusHireToken");

  const getUserId = (item) =>
    item?._id || item?.id || null;

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`,
  });

  const logout = () => {
    localStorage.removeItem("campusHireToken");
    localStorage.removeItem("campusHireCurrentUser");
    navigate("/login", { replace: true });
  };

  const handleUnauthorized = (status) => {
    if (status === 401) {
      logout();
      return true;
    }
    return false;
  };

  // Read JSON responses safely and show useful API errors.
  const readApiResponse = async (response) => {
    const responseText = await response.text();
    let data = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      throw new Error(
        `Invalid server response. HTTP status: ${response.status}`
      );
    }

    if (!response.ok || data.success !== true) {
      throw new Error(
        data.message ||
          `Request failed with status ${response.status}.`
      );
    }

    return data;
  };

  // Load Admin account and TPO accounts
  const loadDashboard = async () => {
    const token = getToken();

    if (!token) {
      navigate("/login", { replace: true });
      setLoading(false);
      return false;
    }

    setLoading(true);
    setError("");

    try {
      const [meResponse, tpoResponse] = await Promise.all([
        fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/admin/tpos`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (
        handleUnauthorized(meResponse.status) ||
        handleUnauthorized(tpoResponse.status)
      ) {
        return false;
      }

      const meData = await readApiResponse(meResponse);
      const tpoData = await readApiResponse(tpoResponse);

      if (meData.user?.role !== "Admin") {
        setError(
          "Access denied. Please sign in with an Admin account."
        );
        return false;
      }

      setUser(meData.user);
      setTpos(Array.isArray(tpoData.tpos) ? tpoData.tpos : []);

      return true;
    } catch (err) {
      setError(
        err.message || "Unable to load the Admin Dashboard."
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Load users with search, role filter, and pagination
  const loadUsers = async (
    page = 1,
    search = userSearch,
    role = userRole
  ) => {
    const token = getToken();

    if (!token) {
      logout();
      return;
    }

    setUsersLoading(true);
    setUsersError("");

    try {
      const params = new URLSearchParams({
        search: search.trim(),
        role,
        page: String(page),
        limit: "10",
      });

      const response = await fetch(
        `${API_URL}/admin/users?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);
      const fetchedUsers = Array.isArray(data.users)
        ? data.users
        : [];

      const pagination = data.pagination || EMPTY_PAGINATION;

      setUsers(fetchedUsers);
      setUserPagination(pagination);
      setUserPage(pagination.page || page);
    } catch (err) {
      setUsersError(err.message || "Unable to load users.");
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    const initializeDashboard = async () => {
      const isAdmin = await loadDashboard();

      if (isAdmin && getToken()) {
        await loadUsers(1);
      }
    };

    initializeDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create a TPO account
  const createTpo = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 12) {
      setError(
        "The TPO password must contain at least 12 characters."
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/admin/tpos`, {
        method: "POST",
        headers: {
          ...getHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);

      setSuccess(data.message || "TPO account created successfully.");
      setForm(EMPTY_TPO_FORM);
      setShowForm(false);

      await loadDashboard();
      await loadUsers(1, userSearch, userRole);
    } catch (err) {
      setError(err.message || "Unable to create TPO account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUserSearch = (event) => {
    event.preventDefault();
    loadUsers(1, userSearch, userRole);
  };

  const handleRoleFilterChange = (event) => {
    const role = event.target.value;
    setUserRole(role);
    loadUsers(1, userSearch, role);
  };

  // Open a user action modal
  const openUserModal = (type, item) => {
    setSelectedUser(item);
    setModalType(type);
    setActionError("");
    setSuccess("");
    setError("");

    setEditForm({
      name: item.name || "",
      email: item.email || "",
      phone: item.phone || "",
      location: item.location || "",
      organization: item.organization || "",
    });

    setNewRole(item.role || "Student");
  };

  const closeUserModal = () => {
    if (actionLoading) return;

    setSelectedUser(null);
    setModalType("");
    setActionError("");
  };

  // Fetch a user's latest details
  const viewUser = async (item) => {
    openUserModal("view", item);
    setActionLoading(true);
    setActionError("");

    try {
      const userId = getUserId(item);

      if (!userId) {
        throw new Error("User ID is missing.");
      }

      const response = await fetch(
        `${API_URL}/admin/users/${encodeURIComponent(userId)}`,
        { headers: getHeaders() }
      );

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);
      const details = data.user || data;

      setSelectedUser(details);
      setEditForm({
        name: details.name || "",
        email: details.email || "",
        phone: details.phone || "",
        location: details.location || "",
        organization: details.organization || "",
      });
    } catch (err) {
      setActionError(err.message || "Unable to load user details.");
    } finally {
      setActionLoading(false);
    }
  };

  // Save edited profile fields
  const updateUser = async (event) => {
    event.preventDefault();

    const userId = getUserId(selectedUser);

    if (!userId) {
      setActionError("Unable to identify this user.");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/admin/users/${encodeURIComponent(userId)}`,
        {
          method: "PUT",
          headers: {
            ...getHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: editForm.name.trim(),
            email: editForm.email.trim(),
            phone: editForm.phone.trim(),
            location: editForm.location.trim(),
            organization: editForm.organization.trim(),
          }),
        }
      );

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);

      setSelectedUser(data.user || selectedUser);
      setModalType("");
      setSuccess(data.message || "User details updated successfully.");

      await loadUsers(userPage, userSearch, userRole);
      await loadDashboard();
    } catch (err) {
      setActionError(err.message || "Unable to update user details.");
    } finally {
      setActionLoading(false);
    }
  };

  // Change a user's role
  const changeUserRole = async (event) => {
    event.preventDefault();

    const userId = getUserId(selectedUser);

    if (!userId) {
      setActionError("User ID is missing. Reopen the modal.");
      return;
    }

    if (String(userId) === String(getUserId(user))) {
      setActionError("You cannot change your own Admin role.");
      return;
    }

    if (!ROLES.includes(newRole)) {
      setActionError("Please select a valid role.");
      return;
    }

    if (newRole === selectedUser.role) {
      setActionError("Please select a different role.");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/admin/users/${encodeURIComponent(userId)}/role`,
        {
          method: "PATCH",
          headers: {
            ...getHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ role: newRole }),
        }
      );

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);

      setModalType("");
      setSelectedUser(null);
      setSuccess(data.message || "User role updated successfully.");

      await loadUsers(userPage, userSearch, userRole);
      await loadDashboard();
    } catch (err) {
      setActionError(err.message || "Unable to change the user's role.");
    } finally {
      setActionLoading(false);
    }
  };

  // Delete a user after confirmation
  const deleteUser = async () => {
    const userId = getUserId(selectedUser);

    if (!userId) {
      setActionError("User ID is missing. Reopen the modal.");
      return;
    }

    if (String(userId) === String(getUserId(user))) {
      setActionError("You cannot delete your own Admin account.");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/admin/users/${encodeURIComponent(userId)}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      if (handleUnauthorized(response.status)) return;

      const data = await readApiResponse(response);

      setModalType("");
      setSelectedUser(null);
      setSuccess(data.message || "User deleted successfully.");

      const targetPage =
        users.length === 1 && userPage > 1
          ? userPage - 1
          : userPage;

      await loadUsers(targetPage, userSearch, userRole);
      await loadDashboard();
    } catch (err) {
      setActionError(err.message || "Unable to delete the user.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="admin-loading">
        <div className="admin-spinner" />
        <p>Loading Admin Dashboard...</p>
      </main>
    );
  }

  return (
    <main className="admin-dashboard">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-brand">
          <div className="admin-brand-icon">CH</div>
          <div>
            <h1>CampusHire</h1>
            <p>Placement Management System</p>
          </div>
        </div>

        <div className="admin-header-actions">
          <span className="admin-role">Administrator</span>
          <button
            type="button"
            className="admin-logout"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      {/* Welcome */}
      <section className="admin-welcome">
        <div>
          <span className="admin-eyebrow">ADMINISTRATION PANEL</span>
          <h2>Welcome{user?.name ? `, ${user.name}` : ""}!</h2>
          <p>Manage TPO accounts and registered CampusHire users.</p>
        </div>

        <button
          type="button"
          className="admin-primary-btn"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowForm((previous) => !previous);
          }}
        >
          {showForm ? "Close Form" : "+ Create TPO Account"}
        </button>
      </section>

      {/* Alerts */}
      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="admin-alert admin-alert-success" role="status">
          {success}
        </div>
      )}

      {/* Statistics */}
      <section className="admin-stats">
        <article className="admin-stat-card">
          <div className="admin-stat-icon">👥</div>
          <p>Total TPO Accounts</p>
          <h3>{tpos.length}</h3>
          <span>Registered placement officers</span>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-icon">🛡️</div>
          <p>Account Access</p>
          <h3>Admin</h3>
          <span>Protected administration</span>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-icon">🎓</div>
          <p>Placement Management</p>
          <h3>CampusHire</h3>
          <span>Centralized placement platform</span>
        </article>
      </section>

      {/* Create TPO form */}
      {showForm && (
        <section className="admin-panel admin-create-panel">
          <div className="admin-panel-heading">
            <div>
              <h3>Create TPO Account</h3>
              <p>Provide the officer's details to create an account.</p>
            </div>
          </div>

          <form className="admin-tpo-form" onSubmit={createTpo}>
            <div className="admin-form-grid">
              <label>
                Full Name *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  autoComplete="name"
                  required
                />
              </label>

              <label>
                Email Address *
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="officer@college.edu"
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Password *
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 12 characters"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </label>

              <label>
                Phone Number
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  autoComplete="tel"
                />
              </label>

              <label className="admin-full-width">
                College / Organization
                <input
                  name="organization"
                  value={form.organization}
                  onChange={handleChange}
                  placeholder="Enter college or organization"
                />
              </label>
            </div>

            <div className="admin-form-actions">
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={() => setShowForm(false)}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="admin-primary-btn"
                disabled={submitting}
              >
                {submitting ? "Creating..." : "Create TPO"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TPO accounts */}
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h3>TPO Accounts</h3>
            <p>Placement officers registered in CampusHire.</p>
          </div>

          <button
            type="button"
            className="admin-secondary-btn"
            onClick={loadDashboard}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        {tpos.length === 0 ? (
          <div className="admin-empty-state">
            <div className="admin-empty-icon">🎓</div>
            <h4>No TPO accounts yet</h4>
            <p>Create a TPO account to get started.</p>
            <button
              type="button"
              className="admin-primary-btn"
              onClick={() => setShowForm(true)}
            >
              Create First TPO
            </button>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Organization</th>
                  <th>Phone</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {tpos.map((tpo) => (
                  <tr key={getUserId(tpo) || tpo.email}>
                    <td>{tpo.name}</td>
                    <td>{tpo.email}</td>
                    <td>{tpo.organization || "—"}</td>
                    <td>{tpo.phone || "—"}</td>
                    <td>
                      <span className="admin-tpo-badge">
                        {tpo.role || "TPO"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* User Management */}
      <section className="admin-panel admin-users-panel">
        <div className="admin-panel-heading">
          <div>
            <h3>User Management</h3>
            <p>View, edit, search, filter, and manage registered accounts.</p>
          </div>

          <button
            type="button"
            className="admin-secondary-btn"
            onClick={() => loadUsers(1, userSearch, userRole)}
            disabled={usersLoading}
          >
            {usersLoading ? "Loading..." : "↻ Refresh Users"}
          </button>
        </div>

        <form className="admin-user-filters" onSubmit={handleUserSearch}>
          <input
            type="search"
            value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)}
            placeholder="Search by name or email"
            aria-label="Search users by name or email"
            maxLength={100}
          />

          <select
            value={userRole}
            onChange={handleRoleFilterChange}
            aria-label="Filter users by role"
          >
            <option value="All">All Roles</option>
            <option value="Student">Students</option>
            <option value="Recruiter">Recruiters</option>
            <option value="TPO">TPOs</option>
            <option value="Admin">Admins</option>
          </select>

          <button
            type="submit"
            className="admin-primary-btn"
            disabled={usersLoading}
          >
            Search
          </button>
        </form>

        {usersError && (
          <div className="admin-alert admin-alert-error" role="alert">
            {usersError}
          </div>
        )}

        <p className="admin-user-count">
          Total matching users: {userPagination.total}
        </p>

        {usersLoading ? (
          <p className="admin-users-message">Loading users...</p>
        ) : users.length === 0 ? (
          <div className="admin-empty-state">
            <div className="admin-empty-icon">👤</div>
            <h4>No users found</h4>
            <p>Try another search term or role filter.</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Organization</th>
                  <th>Location</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((item) => {
                  const itemId = getUserId(item);
                  const isCurrentUser =
                    String(itemId) === String(getUserId(user));

                  return (
                    <tr key={itemId || item.email}>
                      <td>{item.name || "—"}</td>
                      <td>{item.email || "—"}</td>
                      <td>{item.phone || "—"}</td>
                      <td>
                        <span className="admin-tpo-badge">
                          {item.role || "—"}
                        </span>
                      </td>
                      <td>{item.organization || "—"}</td>
                      <td>{item.location || "—"}</td>
                      <td>
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td>
                        <div className="admin-user-actions">
                          <button
                            type="button"
                            className="admin-action-btn admin-view-btn"
                            onClick={() => viewUser(item)}
                            title="View user details"
                          >
                            View
                          </button>

                          <button
                            type="button"
                            className="admin-action-btn admin-edit-btn"
                            onClick={() => openUserModal("edit", item)}
                            title="Edit user"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="admin-action-btn admin-role-btn"
                            onClick={() => openUserModal("role", item)}
                            disabled={isCurrentUser}
                            title="Change user role"
                          >
                            Role
                          </button>

                          <button
                            type="button"
                            className="admin-action-btn admin-delete-btn"
                            onClick={() => openUserModal("delete", item)}
                            disabled={isCurrentUser}
                            title="Delete user"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-user-pagination">
          <button
            type="button"
            className="admin-secondary-btn"
            disabled={usersLoading || userPage <= 1}
            onClick={() =>
              loadUsers(userPage - 1, userSearch, userRole)
            }
          >
            ← Previous
          </button>

          <span>
            Page {userPagination.totalPages === 0 ? 0 : userPage} of{" "}
            {userPagination.totalPages}
          </span>

          <button
            type="button"
            className="admin-secondary-btn"
            disabled={
              usersLoading ||
              userPagination.totalPages === 0 ||
              userPage >= userPagination.totalPages
            }
            onClick={() =>
              loadUsers(userPage + 1, userSearch, userRole)
            }
          >
            Next →
          </button>
        </div>
      </section>

      {/* User action modal */}
      {modalType && selectedUser && (
        <div
          className="admin-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !actionLoading
            ) {
              closeUserModal();
            }
          }}
        >
          <section
            className="admin-user-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-modal-title"
          >
            <div className="admin-user-modal-heading">
              <div>
                <h3 id="admin-user-modal-title">
                  {modalType === "view" && "User Details"}
                  {modalType === "edit" && "Edit User"}
                  {modalType === "role" && "Change User Role"}
                  {modalType === "delete" && "Delete User"}
                </h3>
                <p>{selectedUser.name || selectedUser.email}</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeUserModal}
                disabled={actionLoading}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            {actionError && (
              <div className="admin-alert admin-alert-error" role="alert">
                {actionError}
              </div>
            )}

            {actionLoading && modalType === "view" ? (
              <p className="admin-users-message">
                Loading user details...
              </p>
            ) : (
              <>
                {/* View user */}
                {modalType === "view" && (
                  <div className="admin-user-details">
                    <div>
                      <span>Full Name</span>
                      <strong>{selectedUser.name || "—"}</strong>
                    </div>
                    <div>
                      <span>Email</span>
                      <strong>{selectedUser.email || "—"}</strong>
                    </div>
                    <div>
                      <span>Phone</span>
                      <strong>{selectedUser.phone || "—"}</strong>
                    </div>
                    <div>
                      <span>Role</span>
                      <strong>{selectedUser.role || "—"}</strong>
                    </div>
                    <div>
                      <span>Organization</span>
                      <strong>{selectedUser.organization || "—"}</strong>
                    </div>
                    <div>
                      <span>Location</span>
                      <strong>{selectedUser.location || "—"}</strong>
                    </div>
                    <div>
                      <span>Registered</span>
                      <strong>
                        {selectedUser.createdAt
                          ? new Date(selectedUser.createdAt).toLocaleString()
                          : "—"}
                      </strong>
                    </div>
                  </div>
                )}

                {/* Edit user */}
                {modalType === "edit" && (
                  <form
                    className="admin-user-edit-form"
                    onSubmit={updateUser}
                  >
                    <label>
                      Full Name *
                      <input
                        value={editForm.name}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            name: event.target.value,
                          })
                        }
                        required
                        maxLength={100}
                      />
                    </label>

                    <label>
                      Email Address *
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            email: event.target.value,
                          })
                        }
                        required
                        maxLength={254}
                      />
                    </label>

                    <label>
                      Phone Number
                      <input
                        type="tel"
                        value={editForm.phone}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            phone: event.target.value,
                          })
                        }
                        maxLength={30}
                      />
                    </label>

                    <label>
                      Location
                      <input
                        value={editForm.location}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            location: event.target.value,
                          })
                        }
                        maxLength={100}
                      />
                    </label>

                    <label>
                      Organization
                      <input
                        value={editForm.organization}
                        onChange={(event) =>
                          setEditForm({
                            ...editForm,
                            organization: event.target.value,
                          })
                        }
                        maxLength={150}
                      />
                    </label>

                    <div className="admin-modal-actions">
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={closeUserModal}
                        disabled={actionLoading}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="admin-primary-btn"
                        disabled={actionLoading}
                      >
                        {actionLoading ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                )}

                {/* Change role */}
                {modalType === "role" && (
                  <form
                    className="admin-user-edit-form"
                    onSubmit={changeUserRole}
                  >
                    <p>
                      Current role:{" "}
                      <strong>{selectedUser.role || "—"}</strong>
                    </p>

                    <label>
                      Select New Role
                      <select
                        value={newRole}
                        onChange={(event) =>
                          setNewRole(event.target.value)
                        }
                        required
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </label>

                    <p className="admin-modal-warning">
                      Changing a role may change the user's access
                      to CampusHire features.
                    </p>

                    <div className="admin-modal-actions">
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={closeUserModal}
                        disabled={actionLoading}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="admin-primary-btn"
                        disabled={
                          actionLoading ||
                          newRole === selectedUser.role
                        }
                      >
                        {actionLoading ? "Updating..." : "Update Role"}
                      </button>
                    </div>
                  </form>
                )}

                {/* Delete confirmation */}
                {modalType === "delete" && (
                  <div className="admin-delete-confirmation">
                    <div className="admin-delete-icon">!</div>
                    <p>
                      Are you sure you want to delete{" "}
                      <strong>
                        {selectedUser.name || selectedUser.email}
                      </strong>
                      ?
                    </p>
                    <p className="admin-modal-warning">
                      This action cannot be undone. Confirm that you
                      intend to remove this user account.
                    </p>

                    <div className="admin-modal-actions">
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={closeUserModal}
                        disabled={actionLoading}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn admin-delete-btn"
                        onClick={deleteUser}
                        disabled={actionLoading}
                      >
                        {actionLoading ? "Deleting..." : "Delete User"}
                      </button>
                    </div>
                  </div>
                )}

                {modalType === "view" && (
                  <div className="admin-modal-actions">
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={closeUserModal}
                      disabled={actionLoading}
                    >
                      Close
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* Footer */}
      <footer className="admin-footer">
        © {new Date().getFullYear()} CampusHire · Placement Management
        System
      </footer>
    </main>
  );
}

export default AdminDashboard;
