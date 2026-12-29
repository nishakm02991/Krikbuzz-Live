
const express = require("express");

const router = express.Router();

const {
  getCricketMatches,
  getIndiaCricketMatches,
  getIndiaVenuesMatches,
  getCricketMatchState,
  getCricketMatchScorecard,
} = require("../controllers/cricketController");

const {
  searchOfficialCricketVideos,
} = require("../services/youtubeLiveService");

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

// Get official YouTube cricket videos
// Match-specific videos are preferred.
// General cricket videos are fallback when no match-specific videos exist.
router.get("/youtube/videos", async (req, res) => {
  try {
    const homeTeam =
      typeof req.query.homeTeam === "string"
        ? req.query.homeTeam.trim()
        : "";

    const awayTeam =
      typeof req.query.awayTeam === "string"
        ? req.query.awayTeam.trim()
        : "";

    const requestedMax = Number(req.query.maxResults) || 12;
    const maxResults = Math.min(Math.max(requestedMax, 1), 20);

    const result = await searchOfficialCricketVideos({
      homeTeam,
      awayTeam,
      maxResults,
    });

    return res.status(200).json({
      success: true,
      available: result.available === true,
      videos: result.videos || [],
      matchSpecific: result.matchSpecific === true,
      sourceName:
        result.sourceName || "Verified Official YouTube Channels",
      message:
        result.message || "Official cricket videos fetched successfully.",
    });
  } catch (error) {
    console.error(
      "Official YouTube Videos Route Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      available: false,
      videos: [],
      matchSpecific: false,
      message: "Unable to fetch official cricket videos.",
    });
  }
});

module.exports = router;
