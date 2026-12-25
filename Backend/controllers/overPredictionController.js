
const Match = require("../models/Match");

const {
  predictNextOver,
} = require("../services/overPredictionService");

// Get Next Over Prediction
const getOverPrediction = async (req, res) => {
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

    const prediction = await predictNextOver(
      matchId,
      innings
    );

    return res.status(200).json({
      success: true,
      prediction,
    });
  } catch (error) {
    console.error("Over Prediction Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate over prediction.",
    });
  }
};

module.exports = {
  getOverPrediction,
};
