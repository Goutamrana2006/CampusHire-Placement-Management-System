
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("../models/User");

const createAdmin = async () => {
  try {
    const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } =
      process.env;

    // Validate environment configuration
    if (!MONGO_URI) {
      throw new Error("MONGO_URI is missing from Backend/.env.");
    }

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error(
        "Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in Backend/.env."
      );
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error(
        "ADMIN_PASSWORD must contain at least 12 characters."
      );
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const name = ADMIN_NAME.trim();

    if (!name || !email) {
      throw new Error("Admin name and email cannot be empty.");
    }

    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected.");

    // Never overwrite an existing account.
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.role === "Admin") {
        console.log("An Admin account with this email already exists.");
        return;
      }

      throw new Error(
        "This email already belongs to another account. Use a new email."
      );
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "Admin",
      phone: "",
      location: "India",
      organization: "CampusHire Administration",
    });

    console.log("Admin account created successfully.");
    console.log(`Admin email: ${email}`);
    console.log("You can now log in through the CampusHire login page.");
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

createAdmin();
