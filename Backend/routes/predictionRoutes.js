
const express = require("express");

const {
  submitPrediction,
  getMyPredictions,
} = require("../controllers/predictionController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Submit Prediction (Fan Only)
router.post(
  "/:matchId",
  protect,
  authorizeRoles("FAN"),
  submitPrediction
);

// Get My Predictions
router.get(
  "/my",
  protect,
  authorizeRoles("FAN"),
  getMyPredictions
);

module.exports = router;
