
const MatchMedia = require("../models/MatchMedia");

// =========================================
// VALIDATE MATCH ID
// =========================================

const isValidMatchId = (matchId) => {
  return (
    typeof matchId === "string" &&
    matchId.trim().length > 0 &&
    matchId.length <= 100 &&
    /^[a-zA-Z0-9_-]+$/.test(matchId)
  );
};

// =========================================
// VALIDATE OFFICIAL YOUTUBE URL
// =========================================

const getYouTubeVideoId = (value) => {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return null;

    const host = url.hostname.toLowerCase();

    if (host === "youtu.be" && url.pathname.length > 1) {
      return url.pathname.split("/")[1];
    }

    const allowedHosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtube-nocookie.com",
      "www.youtube-nocookie.com",
    ];

    if (!allowedHosts.includes(host)) return null;

    if (url.pathname === "/watch") {
      return url.searchParams.get("v");
    }

    const match = url.pathname.match(
      /^\/(embed|live|shorts)\/([a-zA-Z0-9_-]+)/
    );

    return match ? match[2] : null;
  } catch {
    return null;
  }
};

// =========================================
// VALIDATE HTTPS COMMENTARY URL
// =========================================

const isValidHttpsUrl = (value) => {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
};

// =========================================
// GET MATCH MEDIA (PUBLIC)
// =========================================

const getMatchMedia = async (req, res) => {
  try {
    // Route uses /:id/media
    const matchId = req.params.id;

    if (!isValidMatchId(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID.",
      });
    }

    const media = await MatchMedia.findOne({
      matchId,
    })
      .select(
        "matchId homeTeam awayTeam liveStream commentary highlights updatedAt"
      )
      .lean();

    return res.status(200).json({
      success: true,
      message: "Match media fetched successfully.",
      data: media || {
        matchId,
        homeTeam: "",
        awayTeam: "",
        liveStream: {
          videoUrl: "",
          sourceName: "",
          isOfficial: false,
        },
        commentary: {
          commentaryUrl: "",
          sourceName: "",
          isOfficial: false,
        },
        highlights: [],
      },
    });
  } catch (error) {
    console.error("Get Match Media Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch match media.",
    });
  }
};

// =========================================
// CREATE / UPDATE MATCH MEDIA (ADMIN)
// =========================================

const updateMatchMedia = async (req, res) => {
  try {
    // Route uses /:id/media
    const matchId = req.params.id;

    const {
      homeTeam,
      awayTeam,
      liveStream,
      commentary,
      highlights,
    } = req.body;

    if (!isValidMatchId(matchId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid match ID.",
      });
    }

    const updateData = {};

    // Team names
    if (homeTeam !== undefined) {
      if (
        typeof homeTeam !== "string" ||
        homeTeam.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid home team name.",
        });
      }

      updateData.homeTeam = homeTeam.trim();
    }

    if (awayTeam !== undefined) {
      if (
        typeof awayTeam !== "string" ||
        awayTeam.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid away team name.",
        });
      }

      updateData.awayTeam = awayTeam.trim();
    }

    // Official live stream
    if (liveStream !== undefined) {
      if (
        !liveStream ||
        typeof liveStream !== "object" ||
        Array.isArray(liveStream)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid live stream details.",
        });
      }

      const videoUrl = liveStream.videoUrl || "";
      const sourceName = liveStream.sourceName || "";

      if (
        typeof videoUrl !== "string" ||
        typeof sourceName !== "string" ||
        videoUrl.length > 1000 ||
        sourceName.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid live stream information.",
        });
      }

      if (videoUrl && !getYouTubeVideoId(videoUrl)) {
        return res.status(400).json({
          success: false,
          message:
            "Only valid HTTPS YouTube video or live URLs are supported.",
        });
      }

      updateData.liveStream = {
        videoUrl: videoUrl.trim(),
        sourceName: sourceName.trim(),
        isOfficial: Boolean(videoUrl),
      };
    }

    // Commentary source
    if (commentary !== undefined) {
      if (
        !commentary ||
        typeof commentary !== "object" ||
        Array.isArray(commentary)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid commentary details.",
        });
      }

      const commentaryUrl = commentary.commentaryUrl || "";
      const sourceName = commentary.sourceName || "";

      if (
        typeof commentaryUrl !== "string" ||
        typeof sourceName !== "string" ||
        commentaryUrl.length > 1000 ||
        sourceName.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid commentary information.",
        });
      }

      if (
        commentaryUrl &&
        !isValidHttpsUrl(commentaryUrl)
      ) {
        return res.status(400).json({
          success: false,
          message: "Commentary URL must be a valid HTTPS URL.",
        });
      }

      updateData.commentary = {
        commentaryUrl: commentaryUrl.trim(),
        sourceName: sourceName.trim(),
        isOfficial: Boolean(commentaryUrl),
      };
    }

    // Official highlights
    if (highlights !== undefined) {
      if (
        !Array.isArray(highlights) ||
        highlights.length > 20
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Highlights must be an array of maximum 20 items.",
        });
      }

      const cleanedHighlights = [];

      for (const item of highlights) {
        if (
          !item ||
          typeof item.title !== "string" ||
          typeof item.videoUrl !== "string" ||
          typeof item.sourceName !== "string"
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid highlight details.",
          });
        }

        if (
          item.title.trim().length === 0 ||
          item.title.length > 120 ||
          item.videoUrl.length > 1000 ||
          item.sourceName.trim().length === 0 ||
          item.sourceName.length > 100 ||
          !getYouTubeVideoId(item.videoUrl)
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Each highlight needs a title, source name and valid YouTube URL.",
          });
        }

        cleanedHighlights.push({
          title: item.title.trim(),
          videoUrl: item.videoUrl.trim(),
          sourceName: item.sourceName.trim(),
          publishedAt: item.publishedAt
            ? new Date(item.publishedAt)
            : null,
        });
      }

      updateData.highlights = cleanedHighlights;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid media information provided.",
      });
    }

    updateData.updatedBy = req.user?._id || null;

    const media = await MatchMedia.findOneAndUpdate(
      { matchId },
      {
        $set: updateData,
        $setOnInsert: { matchId },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    return res.status(200).json({
      success: true,
      message: "Match media saved successfully.",
      data: media,
    });
  } catch (error) {
    console.error("Update Match Media Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save match media.",
    });
  }
};

module.exports = {
  getMatchMedia,
  updateMatchMedia,
};
