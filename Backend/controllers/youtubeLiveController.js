
const { searchOfficialLiveVideo } = require("../services/youtubeLiveService");

const getAutoYouTubeLive = async (req, res) => {
  try {
    const { id } = req.params;

    const homeTeam =
      typeof req.query.homeTeam === "string"
        ? req.query.homeTeam.trim()
        : "";

    const awayTeam =
      typeof req.query.awayTeam === "string"
        ? req.query.awayTeam.trim()
        : "";

    if (
      !id ||
      !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
      !homeTeam ||
      !awayTeam ||
      homeTeam.length > 80 ||
      awayTeam.length > 80
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid match ID and both team names are required.",
      });
    }

    const result = await searchOfficialLiveVideo({
      homeTeam,
      awayTeam,
    });

    return res.status(200).json({
      success: true,
      matchId: id,
      data: result,
    });
  } catch (error) {
    console.error("Auto YouTube Live Controller:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to find an official YouTube live stream.",
    });
  }
};

module.exports = {
  getAutoYouTubeLive,
};
