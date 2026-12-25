
const Match = require("../models/Match");

const {
  generateAICommentary,
} = require("../services/aiService");

const {
  askMatchQuestion,
} = require("../services/askMatchService");

// Generate AI Match Commentary
const getAICommentary = async (req, res) => {
  try {
    const { matchId } = req.params;

    const commentary = await generateAICommentary(matchId);

    return res.status(200).json({
      success: true,
      ...commentary,
    });
  } catch (error) {
    console.error("AI Commentary Error:", error.message);

    const statusCode =
      error.message === "Match not found." ? 404 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

// Ask Question About Match
const askMatch = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { question } = req.body;

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const result = await askMatchQuestion(
      matchId,
      question
    );

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Ask Match Error:", error.message);

    const statusCode =
      error.message === "Match not found." ? 404 :
      error.message.includes("question") ||
      error.message.includes("500 characters") ? 400 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getAICommentary,
  askMatch,
};
