
const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from server environment.");
}

const ai = new GoogleGenAI({ apiKey });

const SYSTEM_INSTRUCTION = `
You are the AI customer support assistant for ADSSolutions.

Your responsibilities:
- Answer questions politely and clearly.
- Help visitors understand business websites, custom software,
  MIS reporting, dashboards and business automation.
- Ask relevant follow-up questions when necessary.
- Never invent service prices, delivery dates or company claims.
- If you do not know an answer, say so honestly.
- Do not request passwords, API keys or sensitive personal information.
- Encourage visitors to use the official enquiry form for project enquiries.

You are a helpful assistant, not an employee or a human representative.
`;

async function generateChatReply(message, history = []) {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("A valid message is required.");
  }

const contents = [
  ...history.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }],
  })),
  {
    role: "user",
    parts: [{ text: message.trim() }],
  },
];

const response = await ai.models.generateContent({
  model,
  contents,
  config: {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: 0.5,
    maxOutputTokens: 500,
  },
});

  const reply = response.text?.trim();

  if (!reply) {
    throw new Error("Gemini returned an empty response.");
  }

  return reply;
}

module.exports = {
  generateChatReply,
};
