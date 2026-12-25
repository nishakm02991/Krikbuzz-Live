
const express = require("express");

const {
  getAICommentary,
  askMatch,
} = require("../controllers/aiController");

const {
  protect,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Generate AI Match Commentary
router.get("/commentary/:matchId", getAICommentary);

// Ask Questions About Match (Authenticated Users)
router.post("/ask/:matchId", protect, askMatch);

module.exports = router;
