
const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Job title is required."],
      trim: true,
    },

    company: {
      type: String,
      required: [true, "Company name is required."],
      trim: true,
    },

    location: {
      type: String,
      required: [true, "Job location is required."],
      trim: true,
    },

    salary: {
      type: String,
      default: "Not disclosed",
      trim: true,
    },

    experience: {
      type: String,
      default: "Fresher",
      trim: true,
    },

    description: {
      type: String,
      required: [true, "Job description is required."],
      trim: true,
    },

    skills: {
      type: [String],
      default: [],
    },

    jobType: {
      type: String,
      enum: ["Full-time", "Part-time", "Internship", "Contract"],
      default: "Full-time",
    },

    lastDate: {
      type: Date,
      default: null,
      validate: {
        validator: function (value) {
          if (!value) return true;
          return !Number.isNaN(new Date(value).getTime());
        },
        message: "Please provide a valid application deadline.",
      },
    },

    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recruiter reference is required."],
    },

    status: {
      type: String,
      enum: ["Active", "Closed"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Job", jobSchema);
