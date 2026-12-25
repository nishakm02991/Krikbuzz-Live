
const Match = require("../models/Match");

const {
  generateMatchStats,
} = require("../services/matchStatsService");

// Get Match Statistics
const getMatchStats = async (req, res) => {
  try {
    const { matchId } = req.params;
    const innings = Number(req.query.innings || 1);

    if (![1, 2].includes(innings)) {
      return res.status(400).json({
        success: false,
        message: "Innings must be 1 or 2.",
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const stats = await generateMatchStats(matchId, innings);

    return res.status(200).json({
      success: true,
      match: {
        id: match._id,
        teamA: match.teamA,
        teamB: match.teamB,
        matchType: match.matchType,
        venue: match.venue,
        status: match.status,
      },
      stats,
    });
  } catch (error) {
    console.error("Match Stats Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate match statistics.",
    });
  }
};

module.exports = {
  getMatchStats,
};
