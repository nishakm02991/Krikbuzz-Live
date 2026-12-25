
const express = require("express");
const router = express.Router();

const {
  getReplayMatches,
  getReplayMatchDetails,
} = require("../controllers/cricsheetReplayController");

// Search historical matches
router.get("/matches", getReplayMatches);

// Get match details and ball-by-ball deliveries
router.get("/matches/:matchId", getReplayMatchDetails);

module.exports = router;
