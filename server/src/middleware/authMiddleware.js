
const supabase = require("../config/supabase");
const { adminEmails } = require("../config/environment");
const { identity, can } = require("../access/policy");
const { logServerError } = require("../utils/errorLogger");

// Verify admin authentication
const requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const token = authHeader.split(" ")[1];

    // Verify Supabase access token
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    const profile = identity(data.user, adminEmails);
    req.isAdmin = can(profile, "crm.manage");
    if (!req.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied.",
      });
    }

    req.user = data.user;

    next();

  } catch (error) {
    logServerError("Admin authentication", error, req);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};

module.exports = { requireAdmin };
