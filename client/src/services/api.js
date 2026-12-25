
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function checkBackendHealth() {
  try {
    const response = await fetch(`${API_URL}/api/health`);

    if (!response.ok) {
      throw new Error("Backend request failed");
    }

    return await response.json();

  } catch (error) {
    console.error("Backend connection error:", error);

    return {
      success: false,
      message: "Unable to connect to backend",
    };
  }
}

export async function submitEnquiry(fields) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
  } catch {
    throw new Error("We could not confirm delivery. Check your connection. Your details are still here.");
  }
  if (response.status === 429) {
    throw new Error("Too many attempts. Please wait 15 minutes before trying again.");
  }
  const data = await response.json().catch(() => null);
  if (response.status === 400) {
    throw new Error(data?.message || "Check the fields and try again.");
  }
  if (!response.ok || !data?.success) {
    throw new Error("We could not confirm your enquiry. Your details are saved on this page. Please try again later.");
  }
}



export async function sendChatMessage(message, history = []) {
  let response;

  try {
    response = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        history: history.slice(-10),
      }),
    });
  } catch {
    throw new Error(
      "Unable to connect to our assistant. Please check your internet connection."
    );
  }

  const data = await response.json().catch(() => null);

  if (response.status === 429) {
    throw new Error(
      data?.message || "Too many messages. Please wait before trying again."
    );
  }

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.message || "Our AI assistant is temporarily unavailable. Please try again."
    );
  }

  return data.reply;
}