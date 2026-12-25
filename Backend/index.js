
const dotenv = require("dotenv");

// Load environment variables FIRST
dotenv.config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const http = require("http");
const { Server } = require("socket.io");

// Database
const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const testRoutes = require("./routes/testRoutes");
const matchRoutes = require("./routes/matchRoutes");
const ballRoutes = require("./routes/ballRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const aiRoutes = require("./routes/aiRoutes");
const simulatorRoutes = require("./routes/simulatorRoutes");
const scorecardRoutes = require("./routes/scorecardRoutes");
const matchStatsRoutes = require("./routes/matchStatsRoutes");
const overPredictionRoutes = require("./routes/overPredictionRoutes");
const aiPredictionRoutes = require("./routes/aiPredictionRoutes");
const cricketRoutes = require("./routes/cricketRoutes");

// Additional Feature Routes
const profileRoutes = require("./routes/profileRoutes");
const communityRoutes = require("./routes/communityRoutes");
const playerRoutes = require("./routes/playerRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

// Historical Cricsheet Replay Routes
const cricsheetReplayRoutes = require("./routes/cricsheetReplayRoutes");

// Security Middleware
const chatRateLimit = require("./middleware/chatRateLimit");
const authRateLimit = require("./middleware/authRateLimit");

const {
  notFound,
  errorHandler,
} = require("./middleware/errorMiddleware");

// Socket Services
const {
  initializeSocket,
} = require("./services/socketService");

const {
  initializeChatSocket,
} = require("./services/chatSocketService");

const app = express();

// Render Proxy Configuration
app.set("trust proxy", 1);

// Allowed Frontend Origins
const allowedOrigins = [
  "http://localhost:5173",
  "https://krikbuzz-live-one-amber.vercel.app",
];

// Security Headers
app.use(helmet());

// CORS Configuration
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);

// Limit incoming JSON request size
app.use(express.json({ limit: "100kb" }));

// Home API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Krikbuzz Live API!",
  });
});

// Health Check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Krikbuzz Live Backend is healthy!",
  });
});

// Core API Routes
app.use("/api/auth", authRateLimit, authRoutes);
app.use("/api/test", testRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/balls", ballRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRateLimit, chatRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/ai", aiRoutes);

// Match Features
app.use("/api/simulator", simulatorRoutes);
app.use("/api/scorecard", scorecardRoutes);
app.use("/api/stats", matchStatsRoutes);
app.use("/api/over-predictions", overPredictionRoutes);
app.use("/api/ai-predictions", aiPredictionRoutes);

// User Features
app.use("/api/profile", profileRoutes);
app.use("/api/community", communityRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/notifications", notificationRoutes);

// Real Cricket API Routes
app.use("/api/cricket", cricketRoutes);

// Historical Ball-by-Ball Replay Routes
app.use("/api/cricket/replay", cricsheetReplayRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

// HTTP Server
const server = http.createServer(app);

// Socket.IO Server
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// Initialize Socket Services
initializeSocket(io);
initializeChatSocket(io);

// Start Backend Server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5001;

    server.listen(PORT, () => {
      console.log(`Krikbuzz Live server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Backend Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();
