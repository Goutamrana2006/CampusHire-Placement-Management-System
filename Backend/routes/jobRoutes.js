const express = require("express");
const mongoose = require("mongoose");
const Job = require("../models/Job");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// POST: Recruiter creates a job
router.post("/", authMiddleware, async (req, res) => {
    try {
        // Only recruiters can post jobs
        if (req.user.role !== "Recruiter") {
            return res.status(403).json({
                message: "Only recruiters can post jobs."
            });
        }

        const {
            title,
            company,
            location,
            salary,
            experience,
            description,
            skills,
            jobType
        } = req.body;

        // Validate required fields
        if (!title || !company || !location || !description) {
            return res.status(400).json({
                message: "Title, company, location and description are required."
            });
        }

        const job = await Job.create({
            title,
            company,
            location,
            salary,
            experience,
            description,
            skills,
            jobType,
            recruiter: req.user.userId
        });

        res.status(201).json({
            message: "Job created successfully.",
            job
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to create job.",
            error: error.message
        });
    }
});

// GET: List all active jobs
router.get("/", async (req, res) => {
    try {
        const jobs = await Job.find({ status: "Active" })
            .sort({ createdAt: -1 });

        console.log("Jobs found:", jobs.length);

        res.status(200).json({
            success: true,
            count: jobs.length,
            jobs: jobs
        });

    } catch (error) {
        console.error("Error fetching jobs:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch jobs."
        });
    }
});
// GET: Recruiter views their own jobs
router.get("/my-jobs", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "Recruiter") {
            return res.status(403).json({
                message: "Only recruiters can view their jobs."
            });
        }

        const jobs = await Job.find({
            recruiter: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Error fetching recruiter jobs:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch recruiter jobs."
        });
    }
});


// PATCH: Recruiter closes their own job
router.patch("/:id/close", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "Recruiter") {
            return res.status(403).json({
                message: "Only recruiters can close jobs."
            });
        }

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID."
            });
        }

        const job = await Job.findOne({
            _id: id,
            recruiter: req.user.userId
        });

        if (!job) {
            return res.status(404).json({
                message: "Job not found or you do not own this job."
            });
        }

        if (job.status === "Closed") {
            return res.status(400).json({
                message: "This job is already closed."
            });
        }

        job.status = "Closed";
        await job.save();

        res.status(200).json({
            success: true,
            message: "Job closed successfully.",
            job
        });

    } catch (error) {
        console.error("Error closing job:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to close job."
        });
    }
});
// GET: Fetch one job by ID (public)
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid job ID."
            });
        }

        const job = await Job.findOne({
            _id: id,
            status: "Active"
        });

        if (!job) {
            return res.status(404).json({
                message: "Job not found."
            });
        }

        res.status(200).json(job);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch job.",
            error: error.message
        });
    }
});

module.exports = router;