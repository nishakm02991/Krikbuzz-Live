
const express = require("express");

const {
  getLeaderboard,
} = require("../controllers/leaderboardController");

const router = express.Router();

// Get Top Fans Leaderboard
router.get("/", getLeaderboard);

module.exports = router;
