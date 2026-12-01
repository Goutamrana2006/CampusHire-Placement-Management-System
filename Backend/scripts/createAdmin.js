const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config({
  path: require("path").join(__dirname, "../.env"),
});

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

    // Find existing Admin account
    const existingAdmin = await User.findOne({ role: "Admin" });

    // Check whether the configured email belongs to another account
    const emailUser = await User.findOne({ email });

    if (emailUser && emailUser.role !== "Admin") {
      throw new Error(
        "This email already belongs to another account. Choose a different email."
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    // Update existing Admin
    if (existingAdmin) {
      existingAdmin.name = name;
      existingAdmin.email = email;
      existingAdmin.password = hashedPassword;
      existingAdmin.phone = "";
      existingAdmin.location = "India";
      existingAdmin.organization = "CampusHire Administration";

      await existingAdmin.save();

      console.log("--------------------------------");
      console.log("Existing Admin account updated!");
      console.log("Admin email:", email);
      console.log("Admin password updated and hashed.");
      console.log("--------------------------------");

      return;
    }

    // Create new Admin if one doesn't exist
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "Admin",
      phone: "",
      location: "India",
      organization: "CampusHire Administration",
    });

    console.log("--------------------------------");
    console.log("Admin account created successfully!");
    console.log("Admin email:", email);
    console.log("Password securely hashed.");
    console.log("--------------------------------");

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