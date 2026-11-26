
const mongoose = require("mongoose");
const Job = require("./models/Job");
const User = require("./models/User");
require("dotenv").config();

const demoJobs = [
  {
    title: "Frontend Developer",
    company: "Google",
    location: "Bangalore",
    salary: "12-18 LPA",
    experience: "Fresher",
    description:
      "Build responsive, accessible web applications using modern frontend technologies.",
    skills: ["HTML", "CSS", "JavaScript", "React"],
    jobType: "Full-time",
  },
  {
    title: "Software Engineer",
    company: "Microsoft",
    location: "Hyderabad",
    salary: "10-16 LPA",
    experience: "Fresher",
    description:
      "Develop, test, and maintain scalable software applications.",
    skills: ["Java", "Python", "DSA", "SQL"],
    jobType: "Full-time",
  },
  {
    title: "Java Developer",
    company: "Infosys",
    location: "Pune",
    salary: "4-7 LPA",
    experience: "Fresher",
    description:
      "Develop and maintain enterprise applications using Java.",
    skills: ["Java", "SQL", "OOP", "Spring Boot"],
    jobType: "Full-time",
  },
  {
    title: "Backend Developer",
    company: "Amazon",
    location: "Bangalore",
    salary: "12-20 LPA",
    experience: "Fresher",
    description:
      "Build reliable backend services and APIs for scalable applications.",
    skills: ["Node.js", "Java", "MongoDB", "REST API"],
    jobType: "Full-time",
  },
  {
    title: "Software Developer",
    company: "TCS",
    location: "Bhubaneswar",
    salary: "3.5-7 LPA",
    experience: "Fresher",
    description:
      "Contribute to software development, testing, and maintenance.",
    skills: ["C", "Java", "SQL", "Problem Solving"],
    jobType: "Full-time",
  },
  {
    title: "Associate Software Engineer",
    company: "Accenture",
    location: "Hyderabad",
    salary: "4-8 LPA",
    experience: "Fresher",
    description:
      "Assist in designing, developing, and testing business applications.",
    skills: ["JavaScript", "SQL", "Python", "Communication"],
    jobType: "Full-time",
  },
];

async function seedDemoJobs() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from your .env file.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");

    // Find an existing recruiter to satisfy the Job model.
    const recruiter = await User.findOne({ role: "Recruiter" });

    if (!recruiter) {
      throw new Error(
        "No recruiter account exists. Create a recruiter account first."
      );
    }

    let added = 0;
    let skipped = 0;

    for (const item of demoJobs) {
      const exists = await Job.findOne({
        title: item.title,
        company: item.company,
      });

      if (exists) {
        console.log(
          `Skipped existing job: ${item.title} at ${item.company}`
        );
        skipped++;
        continue;
      }

      const job = await Job.create({
        ...item,
        recruiter: recruiter._id,
        status: "Active",
      });

      console.log(
        `Added: ${job.title} at ${job.company} — ID: ${job._id}`
      );
      added++;
    }

    console.log(`\nFinished. Added: ${added}; skipped: ${skipped}.`);
  } catch (error) {
    console.error("Could not seed demo jobs:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoJobs();
