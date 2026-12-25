
const { generateChatReply } = require("../services/geminiService");

async function sendChatMessage(req, res) {
  try {
    const { message, history = [] } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message (maximum 1000 characters).",
      });
    }

    if (!Array.isArray(history) || history.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    let totalHistoryLength = 0;

    const normalizedHistory = [];

    for (const item of history) {
      if (
        !item ||
        !["user", "assistant"].includes(item.role) ||
        typeof item.text !== "string" ||
        !item.text.trim() ||
        item.text.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation history message.",
        });
      }

      const text = item.text.trim();
      totalHistoryLength += text.length;

      if (totalHistoryLength > 4000) {
        return res.status(400).json({
          success: false,
          message: "Conversation history is too long.",
        });
      }

      normalizedHistory.push({
        role: item.role,
        text,
      });
    }

    const reply = await generateChatReply(
      message.trim(),
      normalizedHistory
    );

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Chat controller error:", error.message);

    return res.status(503).json({
      success: false,
      message: "Our AI assistant is temporarily unavailable. Please try again.",
    });
  }
}

module.exports = {
  sendChatMessage,
};


module.exports = {
  sendChatMessage,
};
