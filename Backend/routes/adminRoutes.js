
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// All routes require authenticated Admin access.
router.use(authMiddleware, adminMiddleware);

const ALLOWED_ROLES = ["Student", "Recruiter", "TPO", "Admin"];
const EDITABLE_FIELDS = [
  "name",
  "email",
  "phone",
  "location",
  "organization",
];

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidId = (id) => mongoose.isValidObjectId(id);

const publicUser = (user) => {
  const data = user.toObject ? user.toObject() : user;
  const { password, __v, ...safeUser } = data;
  return safeUser;
};

// ========================================
// CREATE A TPO ACCOUNT
// POST /api/admin/tpos
// ========================================
router.post("/tpos", async (req, res) => {
  try {
    const { name, email, password, phone, organization } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    if (password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "TPO password must contain at least 12 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const tpo = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: typeof phone === "string" ? phone.trim() : "",
      organization:
        typeof organization === "string"
          ? organization.trim()
          : "",
      role: "TPO",
    });

    return res.status(201).json({
      success: true,
      message: "TPO account created successfully.",
      tpo: publicUser(tpo),
    });
  } catch (error) {
    console.error("Create TPO error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create TPO account.",
    });
  }
});

// ========================================
// LIST TPO ACCOUNTS
// GET /api/admin/tpos
// ========================================
router.get("/tpos", async (req, res) => {
  try {
    const tpos = await User.find({ role: "TPO" })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: tpos.length,
      tpos,
    });
  } catch (error) {
    console.error("Fetch TPO accounts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch TPO accounts.",
    });
  }
});

// ========================================
// LIST AND SEARCH USERS
// GET /api/admin/users
// ?search=name-or-email&role=Student&page=1&limit=10
// ========================================
router.get("/users", async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";

    const role =
      typeof req.query.role === "string"
        ? req.query.role
        : "";

    if (
      role &&
      role !== "All" &&
      !ALLOWED_ROLES.includes(role)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role filter.",
      });
    }

    const parsedPage = Number.parseInt(req.query.page, 10);
    const parsedLimit = Number.parseInt(req.query.limit, 10);

    const page =
      Number.isFinite(parsedPage) && parsedPage > 0
        ? Math.min(parsedPage, 1000000)
        : 1;

    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : 10;

    const filter = {};

    if (role && role !== "All") {
      filter.role = role;
    }

    if (search) {
      const safeSearch = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { name: safeSearch },
        { email: safeSearch },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
    });
  }
});

// ========================================
// VIEW ONE USER
// GET /api/admin/users/:id
// ========================================
router.get("/users/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(req.params.id)
      .select("-password")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("View user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user details.",
    });
  }
});

// ========================================
// EDIT USER DETAILS
// PUT /api/admin/users/:id
// Editable: name, email, phone, location, organization
// Role changes use the separate role endpoint.
// ========================================
router.put("/users/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const updates = {};
    const body = req.body || {};

    for (const field of EDITABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        if (typeof body[field] !== "string") {
          return res.status(400).json({
            success: false,
            message: `${field} must be a string.`,
          });
        }

        updates[field] = body[field].trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No editable fields provided.",
      });
    }

    if (updates.name !== undefined && !updates.name) {
      return res.status(400).json({
        success: false,
        message: "Name cannot be empty.",
      });
    }

    if (updates.email !== undefined) {
      if (!updates.email) {
        return res.status(400).json({
          success: false,
          message: "Email cannot be empty.",
        });
      }

      updates.email = updates.email.toLowerCase();

      const duplicate = await User.findOne({
        email: updates.email,
        _id: { $ne: req.params.id },
      }).select("_id");

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This email is already registered.",
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Update user error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid user information.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update user.",
    });
  }
});

// ========================================
// CHANGE USER ROLE
// PATCH /api/admin/users/:id/role
// Body: { "role": "Recruiter" }
// ========================================
router.patch("/users/:id/role", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (!ALLOWED_ROLES.includes(req.body?.role)) {
      return res.status(400).json({
        success: false,
        message: "A valid role is required.",
      });
    }

    if (String(req.user.userId) === req.params.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role: req.body.role } },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Change user role error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to change user role.",
    });
  }
});

// ========================================
// DELETE USER
// DELETE /api/admin/users/:id
// ========================================
router.delete("/users/:id", async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (String(req.user.userId) === req.params.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully.",
      deletedUserId: String(user._id),
    });
  } catch (error) {
    console.error("Delete user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete user.",
    });
  }
});

module.exports = router;
