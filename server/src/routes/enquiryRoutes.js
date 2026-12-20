
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  createEnquiry,
  getEnquiries,
  updateEnquiryStatus,
  updateEnquiryFollowUp,
  getEnquiryStatusHistory,
  createEnquiryNote,
  getEnquiryNotes,
} = require("../controllers/enquiryController");

const { requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

const publicEnquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many enquiry submissions. Please try again in 15 minutes.",
  },
});

// Public: Customer submits enquiry
router.post("/", publicEnquiryLimiter, createEnquiry);

// Protected: Admin retrieves enquiries
router.get("/", requireAdmin, getEnquiries);

// Protected: Admin updates enquiry status
router.patch("/:id/status", requireAdmin, updateEnquiryStatus);

// Protected: Admin updates enquiry follow-up date
router.patch("/:id/follow-up", requireAdmin, updateEnquiryFollowUp);

router.get("/:id/history", requireAdmin, getEnquiryStatusHistory);

// Protected: Admin creates an internal note
router.post("/:id/notes", requireAdmin, createEnquiryNote);

// Protected: Admin retrieves internal notes
router.get("/:id/notes", requireAdmin, getEnquiryNotes);

module.exports = router;
