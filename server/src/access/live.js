const express = require("express");
const { identity, describe } = require("./policy");

// Read-only Supabase Auth adapter. No admin API, profile writes or table queries.
module.exports = function live({ auth, adminEmails }) {
  const router = express.Router();
  router.get("/me", async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const token = /^Bearer ([^\s]+)$/.exec(req.get("authorization") || "")?.[1];
    if (!token)
      return res.status(401).json({ message: "Sign in to continue." });
    try {
      const { data, error } = await auth.getUser(token);
      if (error || !data?.user)
        return res.status(401).json({ message: "Your session has expired." });
      const user = identity(data.user, adminEmails);
      if (!user)
        return res
          .status(403)
          .json({
            message: "No active portal profile. Contact your administrator.",
          });
      res.json({ profile: describe(user) });
    } catch {
      res.status(503).json({ message: "Unable to verify your session." });
    }
  });
  return router;
};
