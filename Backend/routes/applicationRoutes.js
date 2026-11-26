const express = require("express");
const mongoose = require("mongoose");

const Application = require("../models/Application");
const Job = require("../models/Job");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// POST: Student applies for a job
router.post("/", authMiddleware, async (req, res) => {
    // Diagnostic logs - inside the route handler
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Request body:", req.body);

    try {
        // Check whether request body exists
        if (!req.body || typeof req.body !== "object") {
            return res.status(400).json({
                success: false,
                message: "Request body is missing. Send JSON data."
            });
        }

        // Only students can apply
        if (req.user.role !== "Student") {
            return res.status(403).json({
                success: false,
                message: "Only students can apply for jobs."
            });
        }

        const { jobId, resume, coverLetter } = req.body;

        // Validate required fields
        if (!jobId || !resume) {
            return res.status(400).json({
                success: false,
                message: "Job ID and resume are required."
            });
        }

        // Validate MongoDB job ID
        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID."
            });
        }

        // Job must exist and be active
        const job = await Job.findOne({
            _id: jobId,
            status: "Active"
        });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found or no longer active."
            });
        }

        // Create application
        const application = await Application.create({
            student: req.user.userId,
            job: jobId,
            resume,
            coverLetter: coverLetter || ""
        });

        return res.status(201).json({
            success: true,
            message: "Application submitted successfully.",
            application
        });

    } catch (error) {
        // Duplicate application
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already applied for this job."
            });
        }

        console.error("Application error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to submit application."
        });
    }
});
// GET: Student views their own applications
router.get("/my-applications", authMiddleware, async (req, res) => {
    try {
        // Only students can view their applications
        if (req.user.role !== "Student") {
            return res.status(403).json({
                success: false,
                message: "Only students can view their applications."
            });
        }

        const applications = await Application.find({
            student: req.user.userId
        })
            .populate("job", "title company location salary experience status")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });

    } catch (error) {
        console.error("Error fetching applications:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch applications."
        });
    }
});
// GET: Recruiter views applications for their jobs
router.get("/recruiter-applications", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "Recruiter") {
            return res.status(403).json({
                success: false,
                message: "Only recruiters can view applications."
            });
        }

        // Find jobs posted by this recruiter
        const jobs = await Job.find({
            recruiter: req.user.userId
        }).select("_id");

        const jobIds = jobs.map(job => job._id);

        // Find applications for those jobs
        const applications = await Application.find({
            job: { $in: jobIds }
        })
            .populate("student", "name email phone")
            .populate("job", "title company location")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });

    } catch (error) {
        console.error("Error fetching recruiter applications:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch recruiter applications."
        });
    }
});


// PATCH: Recruiter updates application status
router.patch("/:id/status", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "Recruiter") {
            return res.status(403).json({
                success: false,
                message: "Only recruiters can update application status."
            });
        }

        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID."
            });
        }

        const allowedStatuses = [
            "Under Review",
            "Shortlisted",
            "Rejected",
            "Selected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application status."
            });
        }

        const application = await Application.findById(id)
            .populate("job", "recruiter title company");

        if (!application || !application.job) {
            return res.status(404).json({
                success: false,
                message: "Application not found."
            });
        }

        // Recruiter can update only applications for their own jobs
        if (
            application.job.recruiter.toString() !==
            req.user.userId
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot update applications for another recruiter's job."
            });
        }

        application.status = status;
        await application.save();

        res.status(200).json({
            success: true,
            message: "Application status updated successfully.",
            application
        });

    } catch (error) {
        console.error("Error updating application status:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update application status."
        });
    }
});
// GET: TPO views all student applications
router.get("/tpo-applications", authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== "TPO") {
            return res.status(403).json({
                success: false,
                message: "Only TPO accounts can view all applications."
            });
        }

        const applications = await Application.find({})
            .populate("student", "name email phone")
            .populate(
                "job",
                "title company location salary experience status"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications
        });
    } catch (error) {
        console.error("Error fetching TPO applications:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch all applications."
        });
    }
});
module.exports = router;