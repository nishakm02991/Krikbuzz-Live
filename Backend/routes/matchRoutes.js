
const express = require("express");

const {
  createMatch,
  getAllMatches,
  getMatchById,
} = require("../controllers/matchController");

const {
  getMatchMedia,
  updateMatchMedia,
} = require("../controllers/matchMediaController");

const {
  getAutoYouTubeLive,
} = require("../controllers/youtubeLiveController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Match media - public
router.get("/:id/media", getMatchMedia);

// Automatic YouTube Live Search - public
router.get("/:id/youtube-live", getAutoYouTubeLive);

// Match media - Admin only
router.put(
  "/:id/media",
  protect,
  authorizeRoles("ADMIN"),
  updateMatchMedia
);

// Get All Matches
router.get("/", getAllMatches);

// Get Match By ID
router.get("/:id", getMatchById);

// Create Match (Admin Only)
router.post(
  "/",
  protect,
  authorizeRoles("ADMIN"),
  createMatch
);

module.exports = router;
