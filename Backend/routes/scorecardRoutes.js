
const express = require("express");

const {
  getScorecard,
} = require("../controllers/scorecardController");

const router = express.Router();

// Get Match Scorecard
router.get("/:matchId", getScorecard);

module.exports = router;
