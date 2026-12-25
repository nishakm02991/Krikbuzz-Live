
const express = require("express");

const {
  addBall,
  getMatchBalls,
} = require("../controllers/ballController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Get Ball-by-Ball Commentary
router.get("/:matchId", getMatchBalls);

// Add Ball (Admin Only)
router.post(
  "/:matchId",
  protect,
  authorizeRoles("ADMIN"),
  addBall
);

module.exports = router;
