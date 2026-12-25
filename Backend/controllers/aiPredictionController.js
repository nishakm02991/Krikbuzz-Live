
const {
  generateAIMatchPrediction,
} = require("../services/aiPredictionService");

// Get AI Match Prediction
const getAIMatchPrediction = async (req, res) => {
  try {
    const { matchId } = req.params;

    const result = await generateAIMatchPrediction(matchId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("AI Prediction Error:", error.message);

    const statusCode =
      error.message === "Match not found." ? 404 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getAIMatchPrediction,
};
