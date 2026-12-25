
const express = require("express");

const {
  searchPlayers,
  getPlayerProfile,
} = require("../controllers/playerController");

const router = express.Router();

// Search players by name
router.get("/search", searchPlayers);

// Get player profile by ID
router.get("/:playerId", getPlayerProfile);

module.exports = router;
