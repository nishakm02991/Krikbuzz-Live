
const {
  searchReplayMatches,
  getReplayByMatchId,
} = require("../services/cricsheetReplayService");

// Search historical matches
const getReplayMatches = async (req, res) => {
  try {
    const result = await searchReplayMatches({
      search: req.query.search || "",
      page: req.query.page || 1,
      limit: req.query.limit || 20,
    });

    return res.status(200).json({
      success: true,
      message: "Historical matches fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Replay matches error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch historical matches",
    });
  }
};

// Get complete historical match replay
const getReplayMatchDetails = (req, res) => {
  try {
    const result = getReplayByMatchId(req.params.matchId);

    return res.status(200).json({
      success: true,
      message: "Historical match replay fetched successfully",
      data: result,
    });
  } catch (error) {
    const isNotFound =
      error.message === "Historical match not found";

    const isInvalid =
      error.message === "Invalid Cricsheet match ID";

    return res.status(isNotFound || isInvalid ? 404 : 500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getReplayMatches,
  getReplayMatchDetails,
};
