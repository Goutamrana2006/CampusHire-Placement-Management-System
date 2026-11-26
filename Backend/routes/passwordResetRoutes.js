
const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");

const User = require("../models/User");
const PasswordReset = require("../models/PasswordReset");
const { sendPasswordResetOtp } = require("../config/mailer");

const router = express.Router();

const ALLOWED_ROLES = ["Student", "Recruiter", "TPO"];

const genericMessage =
  "OTP has been sent to your registered email address. Please check your inbox.";

// Rate limit OTP requests
const requestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many reset requests. Try again later.",
  },
});

// Rate limit OTP verification attempts
const confirmLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

// Hash OTP before storing it
function hashOtp(otp) {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

// Compare hashes safely
function safeHashEqual(a, b) {
  const first = Buffer.from(a, "hex");
  const second = Buffer.from(b, "hex");

  return (
    first.length === second.length &&
    crypto.timingSafeEqual(first, second)
  );
}

// POST /api/password-reset/request
router.post("/request", requestLimiter, async (req, res) => {
  try {
    const { email, accountType } = req.body;

    // Validate input
    if (
      typeof email !== "string" ||
      typeof accountType !== "string" ||
      !email.trim() ||
      !ALLOWED_ROLES.includes(accountType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email and select an account type.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find user by email and account type
    const user = await User.findOne({
      email: normalizedEmail,
      role: accountType,
    });

    // Display an error when the email/account type does not match
    if (!user) {
      return res.status(404).json({
        success: false,
        message:
          "No user found with this email and selected account type. Please enter the correct email address.",
      });
    }

    // Remove previous OTPs for this account
    await PasswordReset.deleteMany({
      email: normalizedEmail,
      accountType,
    });

    // Generate a six-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Save OTP hash with a 10-minute expiry
    await PasswordReset.create({
      email: normalizedEmail,
      accountType,
      otpHash: hashOtp(otp),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      attempts: 0,
      used: false,
    });

    // Send OTP to the user's email
    try {
      await sendPasswordResetOtp(normalizedEmail, otp);
    } catch (mailError) {
      await PasswordReset.deleteMany({
        email: normalizedEmail,
        accountType,
      });

      console.error(
        "Password reset email failed:",
        mailError.message
      );

      return res.status(503).json({
        success: false,
        message:
          "Unable to send the reset email right now. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Password reset request error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not process the reset request.",
    });
  }
});

// POST /api/password-reset/confirm
router.post("/confirm", confirmLimiter, async (req, res) => {
  try {
    const { email, accountType, otp, newPassword } = req.body;

    // Validate input
    if (
      typeof email !== "string" ||
      typeof accountType !== "string" ||
      typeof otp !== "string" ||
      typeof newPassword !== "string" ||
      !email.trim() ||
      !ALLOWED_ROLES.includes(accountType) ||
      !/^\d{6}$/.test(otp) ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a valid account type, six-digit OTP, and password of 8–128 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find an unused, unexpired OTP
    const reset = await PasswordReset.findOne({
      email: normalizedEmail,
      accountType,
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!reset) {
      return res.status(400).json({
        success: false,
        message: "The OTP is invalid or expired. Request a new one.",
      });
    }

    // Limit incorrect OTP attempts
    if (reset.attempts >= 5) {
      await PasswordReset.deleteMany({
        email: normalizedEmail,
        accountType,
      });

      return res.status(429).json({
        success: false,
        message: "Too many incorrect OTP attempts. Request a new code.",
      });
    }

    // Verify OTP
    if (!safeHashEqual(hashOtp(otp), reset.otpHash)) {
      reset.attempts += 1;
      await reset.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    // Verify the account still exists with the selected role
    const user = await User.findOne({
      email: normalizedEmail,
      role: accountType,
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "The reset request is invalid. Request a new code.",
      });
    }

    // Hash the new password
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    // Remove reset records after a successful password change
    await PasswordReset.deleteMany({
      email: normalizedEmail,
      accountType,
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Password reset confirmation error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not reset the password. Please try again.",
    });
  }
});

module.exports = router;
