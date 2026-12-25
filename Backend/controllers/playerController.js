
const {
  searchCricketPlayers,
  getCricketPlayerProfile,
} = require("../services/bigBallsCricketService");

// Search cricket players
const searchPlayers = async (req, res) => {
  try {
    const { name } = req.query;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a player name.",
      });
    }

    const players = await searchCricketPlayers(name, 20);

    return res.status(200).json({
      success: true,
      count: players.length,
      data: players,
    });
  } catch (error) {
    console.error("Player search error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to search cricket players.",
    });
  }
};

// Get player profile
const getPlayerProfile = async (req, res) => {
  try {
    const { playerId } = req.params;

    if (!playerId) {
      return res.status(400).json({
        success: false,
        message: "Player ID is required.",
      });
    }

    const result = await getCricketPlayerProfile(playerId);

    return res.status(200).json({
      success: true,
      data: result.data ?? result,
    });
  } catch (error) {
    console.error("Player profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load player profile.",
    });
  }
};

module.exports = {
  searchPlayers,
  getPlayerProfile,
};
