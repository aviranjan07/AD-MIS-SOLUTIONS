
import { useEffect, useRef, useState } from "react";
import { sendChatMessage } from "../../services/api";
import "./ChatWidget.css";

const INITIAL_MESSAGE = {
  id: 1,
  role: "assistant",
  text: "Hello! Welcome to ADSSolutions. 👋 How can I help you today?",
};

const QUICK_QUESTIONS = [
  "What services do you offer?",
  "I need a business website",
  "Tell me about MIS automation",
];

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  async function handleSend(customMessage) {
    const message = (customMessage ?? input).trim();

    if (!message || isLoading || message.length > 1000) {
      return;
    }

    setInput("");

    const userMessage = {
      id: Date.now(),
      role: "user",
      text: message,
    };

    setMessages((previous) => [...previous, userMessage]);
    setIsLoading(true);

    try {
const recentMessages = messages
  .filter((item) => item.role === "user" || item.role === "assistant")
  .slice(-10);

const history = [];
let totalHistoryLength = 0;

for (const item of [...recentMessages].reverse()) {
  const text = item.text.trim().slice(0, 1000);

  if (!text) continue;

  if (totalHistoryLength + text.length > 4000) {
    break;
  }

  history.push({
    role: item.role,
    text,
  });

  totalHistoryLength += text.length;
}

history.reverse();


const reply = await sendChatMessage(message, history);

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: reply,
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "error",
          text: error.message || "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    handleSend();
  }

  return (
    <div className="ads-chatbot">
      {isOpen && (
        <section
          className="ads-chat-window"
          aria-label="ADSSolutions AI assistant"
        >
          <header className="ads-chat-header">
            <div className="ads-chat-brand">
              <div className="ads-chat-avatar" aria-hidden="true">
                AI
              </div>

              <div>
                <strong>ADSSolutions Assistant</strong>
                <span>
                  <i className="ads-online-dot" />
                  Here to help you
                </span>
              </div>
            </div>

            <button
              type="button"
              className="ads-chat-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              ×
            </button>
          </header>

          <div className="ads-chat-messages" aria-live="polite">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`ads-chat-message ads-chat-${message.role}`}
              >
                {message.text}
              </div>
            ))}

            {messages.length === 1 && (
              <div className="ads-chat-quick-questions">
                <span>Quick questions</span>

                {QUICK_QUESTIONS.map((question) => (
                  <button
                    type="button"
                    key={question}
                    onClick={() => handleSend(question)}
                    disabled={isLoading}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div
                className="ads-chat-message ads-chat-assistant ads-chat-typing"
                aria-label="Assistant is typing"
              >
                <span />
                <span />
                <span />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form className="ads-chat-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your message..."
              maxLength={1000}
              disabled={isLoading}
              aria-label="Your message"
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
            >
              ➤
            </button>
          </form>

          <div className="ads-chat-footer">
            Powered by Gemini · ADSSolutions
          </div>
        </section>
      )}

      <button
        type="button"
        className={`ads-chat-toggle ${isOpen ? "is-open" : ""}`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={isOpen ? "Close chat" : "Open AI chat"}
        aria-expanded={isOpen}
      >
        {isOpen ? "×" : "✦"}
        {!isOpen && <span>Chat with us</span>}
      </button>
    </div>
  );
}
