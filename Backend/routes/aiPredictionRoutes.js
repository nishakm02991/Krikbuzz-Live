
const express = require("express");

const {
  getAIMatchPrediction,
} = require("../controllers/aiPredictionController");

const router = express.Router();

// Get AI Match Prediction
router.get("/:matchId", getAIMatchPrediction);

module.exports = router;
