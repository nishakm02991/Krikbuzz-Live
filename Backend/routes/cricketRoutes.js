
const express = require("express");

const router = express.Router();

const {
  getCricketMatches,
  getIndiaCricketMatches,
  getIndiaVenuesMatches,
  getCricketMatchState,
  getCricketMatchScorecard,
} = require("../controllers/cricketController");

// Get worldwide live, upcoming and completed matches
router.get("/matches", getCricketMatches);

// Get India team matches worldwide
router.get("/india-matches", getIndiaCricketMatches);

// Get matches played at verified Indian venues
router.get("/india-venues", getIndiaVenuesMatches);

// Get particular match live state
router.get("/matches/:matchId/state", getCricketMatchState);

// Get particular match scorecard
router.get("/matches/:matchId/scorecard", getCricketMatchScorecard);

module.exports = router;
