
const mongoose = require("mongoose");
const Prediction = require("../models/Prediction");
const Match = require("../models/Match");

// Submit Over Prediction
const submitPrediction = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { innings, overNumber, predictedRuns } = req.body;

    if (!mongoose.Types.ObjectId.isValid(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID.",
      });
    }

    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(overNumber) ||
      !Number.isInteger(predictedRuns) ||
      innings < 1 ||
      innings > 2 ||
      overNumber < 1 ||
      predictedRuns < 0 ||
      predictedRuns > 36
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid prediction details.",
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    if (match.status !== "LIVE") {
      return res.status(400).json({
        success: false,
        message: "Predictions are available only for live matches.",
      });
    }

    if (innings !== match.currentInnings) {
      return res.status(400).json({
        success: false,
        message: "Prediction innings does not match the current innings.",
      });
    }

    const inningsScore = match.inningsScores?.[innings - 1];

    if (!inningsScore) {
      return res.status(400).json({
        success: false,
        message: "Innings score information is unavailable.",
      });
    }

    if (inningsScore.completed) {
      return res.status(400).json({
        success: false,
        message: "This innings has already been completed.",
      });
    }

    const completedOvers = Number(inningsScore.overs) || 0;
    const ballsInCurrentOver = Number(inningsScore.balls) || 0;

    const currentOver =
      completedOvers + (ballsInCurrentOver > 0 ? 1 : 0);

    if (overNumber <= currentOver) {
      return res.status(400).json({
        success: false,
        message: "This over has already started or finished.",
      });
    }

    const prediction = await Prediction.create({
      match: matchId,
      user: req.user._id,
      innings,
      overNumber,
      predictedRuns,
    });

    return res.status(201).json({
      success: true,
      message: "Prediction submitted successfully!",
      prediction,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already predicted this over.",
      });
    }

    console.error("Prediction Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit prediction.",
    });
  }
};

// Get User Predictions
const getMyPredictions = async (req, res) => {
  try {
    const predictions = await Prediction.find({
      user: req.user._id,
    })
      .populate({
        path: "match",
        select: "teamA teamB status matchType",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: predictions.length,
      predictions,
    });
  } catch (error) {
    console.error("Get Predictions Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch predictions.",
    });
  }
};

module.exports = {
  submitPrediction,
  getMyPredictions,
};
