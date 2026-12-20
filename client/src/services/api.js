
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
