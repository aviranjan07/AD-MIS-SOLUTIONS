const logServerError = (context, error, req) => {
  const isDevelopment = process.env.NODE_ENV === "development";
  const logEntry = {
    timestamp: new Date().toISOString(),
    context,
    name: typeof error?.name === "string" ? error.name : "Error",
    message:
      isDevelopment && typeof error?.message === "string"
        ? error.message
        : "Request failed",
  };

  if (req) {
    logEntry.method = req.method;

    if (typeof req.route?.path === "string") {
      logEntry.route = `${req.baseUrl || ""}${req.route.path}`;
    }
  }

  if (isDevelopment && typeof error?.stack === "string") {
    logEntry.stack = error.stack;
  }

  console.error(JSON.stringify(logEntry));
};

module.exports = { logServerError };
