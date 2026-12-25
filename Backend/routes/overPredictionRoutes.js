
const express = require("express");

const {
  getOverPrediction,
} = require("../controllers/overPredictionController");

const router = express.Router();

// Get Next Over Prediction
router.get("/:matchId", getOverPrediction);

module.exports = router;
