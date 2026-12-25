    require("dotenv").config();

    const { clientUrl, nodeEnv } = require("./src/config/environment");
    const { logServerError } = require("./src/utils/errorLogger");
    const express = require("express");
    const cors = require("cors");
    const helmet = require("helmet");
    const rateLimit = require("express-rate-limit");
    const enquiryRoutes = require("./src/routes/enquiryRoutes");
    const chatRoutes = require("./src/routes/chatRoutes");

    const app = express();
    const PORT = process.env.PORT || 5000;

    // Security headers
    app.use(helmet());

    // CORS configuration
    app.use(
    cors({
        origin: clientUrl,
    })
    );

    // Request body parsing
    app.use(express.json({ limit: "10kb" }));

    // API rate limiting
    const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    });

    app.use("/api", apiLimiter);
    app.use("/api/access", require("./src/access/live")({
      auth: require("./src/config/supabase").auth,
      adminEmails: require("./src/config/environment").adminEmails,
    }));

    // Welcome route
    app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to AD MIS Solutions API",
    });
    });

    // Health check
    app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "AD MIS Solutions API is running!",
        timestamp: new Date().toISOString(),
    });
    });

    // Customer Enquiry Routes
    app.use("/api/enquiries", enquiryRoutes);
    // AI Chatbot Routes
    app.use("/api/chat", chatRoutes);

    // 404 handler
    app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found",
    });
    });

    // Error handler
    app.use((err, req, res, next) => {
    logServerError("Express error", err, req);

    res.status(500).json({
        success: false,
        message: "Internal server error",
    });
    });

    // Start server
    app.listen(PORT, () => {
    console.log("----------------------------------");
    console.log("AD MIS SOLUTIONS BACKEND");
    console.log("----------------------------------");
    console.log(`Server running: http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
