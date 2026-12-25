
const { generateChatReply } = require("../services/geminiService");

async function sendChatMessage(req, res) {
  try {
    const { message } = req.body || {};

    // Validate customer message
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (message.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
    }

    const reply = await generateChatReply(message);

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    // Do not expose API keys or provider error details.
    console.error("Chat service error:", error.message);

    return res.status(503).json({
      success: false,
      message: "Our AI assistant is temporarily unavailable. Please try again.",
    });
  }
}

module.exports = {
  sendChatMessage,
};
