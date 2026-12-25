
const express = require("express");
const rateLimit = require("express-rate-limit");

const { sendChatMessage } = require("../controllers/chatController");

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many chat messages. Please try again in 15 minutes.",
  },
});

// Public: Customer sends a chatbot message
router.post("/", chatLimiter, sendChatMessage);

module.exports = router;
