
const mongoose = require("mongoose");

const Match = require("../models/Match");

const {
  generateScorecard,
} = require("../services/scorecardService");

const getScorecard = async (req, res) => {
  try {
    const { matchId } = req.params;

    const innings = Number(req.query.innings || 1);

    // Validate Match ID
    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID.",
      });
    }

    // Validate innings
    if (![1, 2].includes(innings)) {
      return res.status(400).json({
        success: false,
        message: "Innings must be 1 or 2.",
      });
    }

    // Find match
    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    // Generate selected innings scorecard
    const scorecard = await generateScorecard(
      matchId,
      innings
    );

    // Prepare both innings scores
    const inningsScores = [1, 2].map(
      (inningsNumber) => {
        const savedScore =
          match.inningsScores?.[inningsNumber - 1] || {};

        return {
          runs: Number(savedScore.runs) || 0,
          wickets: Number(savedScore.wickets) || 0,
          overs: `${Number(savedScore.overs) || 0}.${
            Number(savedScore.balls) || 0
          }`,
          completed: Boolean(savedScore.completed),
        };
      }
    );

    // Use ball-derived totals for selected innings
    inningsScores[innings - 1] = {
      runs: scorecard.totalRuns,
      wickets: scorecard.totalWickets,
      overs: scorecard.totalOvers,
      completed:
        Boolean(
          match.inningsScores?.[innings - 1]?.completed
        ),
    };

    const currentInnings = match.currentInnings || 1;

    const currentScore =
      inningsScores[currentInnings - 1];

    return res.status(200).json({
      success: true,

      match: {
        id: match._id,

        teams: {
          teamA: match.teams?.teamA || null,
          teamB: match.teams?.teamB || null,
        },

        matchType: match.matchType,
        venue: match.venue,
        status: match.status,

        currentInnings,

        score: currentScore,

        inningsScores,

        result: match.result || null,

        completedAt: match.completedAt || null,
      },

      scorecard,
    });
  } catch (error) {
    console.error(
      "Scorecard Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to generate scorecard.",
    });
  }
};

module.exports = {
  getScorecard,
};
