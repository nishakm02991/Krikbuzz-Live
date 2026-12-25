
const express = require("express");

const {
  getMatchStats,
} = require("../controllers/matchStatsController");

const router = express.Router();

// Get Match Statistics
router.get("/:matchId", getMatchStats);

module.exports = router;
