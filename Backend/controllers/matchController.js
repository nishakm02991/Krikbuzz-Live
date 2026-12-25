
const mongoose = require("mongoose");
const Match = require("../models/Match");

// Create New Match (Admin Only)
const createMatch = async (req, res) => {
  try {
    const {
      teamA,
      teamB,
      matchType,
      venue,
      startTime,
    } = req.body;

    if (
      !teamA?.name ||
      !teamA?.shortName ||
      !teamB?.name ||
      !teamB?.shortName ||
      !venue
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete team details and venue are required.",
      });
    }

    const match = await Match.create({
      teamA,
      teamB,
      matchType: matchType || "T20",
      venue,
      startTime,
      status: "SCHEDULED",
    });

    return res.status(201).json({
      success: true,
      message: "Match created successfully!",
      match,
    });
  } catch (error) {
    console.error("Create Match Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create match.",
    });
  }
};

// Get All Matches
const getAllMatches = async (req, res) => {
  try {
    const matches = await Match.find()
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    console.error("Get Matches Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch matches.",
    });
  }
};

// Get Single Match
const getMatchById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID.",
      });
    }

    const match = await Match.findById(id)
      .lean()
      .exec();

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    return res.status(200).json({
      success: true,
      match,
    });
  } catch (error) {
    console.error("Get Match Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch match.",
    });
  }
};

module.exports = {
  createMatch,
  getAllMatches,
  getMatchById,
};
