const configuredNodeEnv = process.env.NODE_ENV?.trim();
const nodeEnv = configuredNodeEnv || "development";

if (nodeEnv !== "development" && nodeEnv !== "production") {
  throw new Error("NODE_ENV must be either 'development' or 'production'.");
}

process.env.NODE_ENV = nodeEnv;

const isProduction = nodeEnv === "production";
const configuredClientUrl = process.env.CLIENT_URL?.trim();
let clientUrl;

if (!configuredClientUrl) {
  if (isProduction) {
    throw new Error("CLIENT_URL is required in production.");
  }

  clientUrl = "http://localhost:5173";
} else {
  let parsedClientUrl;

  try {
    parsedClientUrl = new URL(configuredClientUrl);
  } catch {
    throw new Error("CLIENT_URL must be a valid HTTP or HTTPS origin.");
  }

  if (
    !["http:", "https:"].includes(parsedClientUrl.protocol) ||
    parsedClientUrl.pathname !== "/" ||
    parsedClientUrl.search ||
    parsedClientUrl.hash ||
    parsedClientUrl.username ||
    parsedClientUrl.password
  ) {
    throw new Error("CLIENT_URL must be a valid HTTP or HTTPS origin.");
  }

  clientUrl = parsedClientUrl.origin;
}

const configuredAdminEmails = process.env.ADMIN_EMAILS?.trim();
let adminEmails = [];

if (!configuredAdminEmails) {
  if (isProduction) {
    throw new Error("ADMIN_EMAILS is required in production.");
  }
} else {
  adminEmails = configuredAdminEmails
    .split(",")
    .map((email) => email.trim().toLowerCase());

  const emailPattern = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

  if (adminEmails.some((email) => !emailPattern.test(email))) {
    throw new Error("ADMIN_EMAILS must contain only valid comma-separated email addresses.");
  }

  adminEmails = [...new Set(adminEmails)];
}

module.exports = {
  adminEmails,
  clientUrl,
  nodeEnv,
};
