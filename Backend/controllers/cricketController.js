
const Match = require("../models/Match");

// Official YouTube cricket videos service
const {
  searchOfficialCricketVideos,
} = require("../services/youtubeLiveService");

// SportScore is now the primary provider for match data.
const {
  getCurrentMatches,
  getIndiaMatches,
  getMatchState,
  getMatchScorecard,
} = require("../services/sportScoreCricketService");

// =========================================
// EXTERNAL API COOLDOWN
// =========================================

let providerCooldownUntil = 0;

const QUOTA_COOLDOWN = 30 * 60 * 1000;
const GENERAL_COOLDOWN = 60 * 1000;

// =========================================
// INDIA TEAM IDENTIFICATION
// =========================================

const normalizeTeamName = (team) => {
  const name =
    typeof team === "string"
      ? team
      : team?.name || team?.short_name || team?.shortName || "";

  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

const isIndiaTeam = (team) => {
  const name = normalizeTeamName(team);

  return [
    "india",
    "ind",
    "indiawomen",
    "indw",
    "indiaa",
    "indiau19",
    "indiaunder19",
  ].includes(name);
};

const isIndiaMatch = (match) => {
  return (
    isIndiaTeam(match?.home) ||
    isIndiaTeam(match?.away) ||
    isIndiaTeam(match?.teamA) ||
    isIndiaTeam(match?.teamB)
  );
};

// =========================================
// VENUE LOCATION IDENTIFICATION
// =========================================

const normalizeCountry = (country) => {
  const value =
    typeof country === "string"
      ? country
      : country?.name || country?.country || "";

  return String(value).trim().toLowerCase();
};

const isVerifiedIndianVenue = (match) => {
  const venue = match?.venue;

  const venueName =
    typeof venue === "string"
      ? venue
      : venue?.name || venue?.venue_name || "";

  const country =
    match?.country ||
    match?.venue_country ||
    venue?.country ||
    match?.location?.country ||
    venue?.location?.country ||
    "";

  const venueVerified =
    match?.venueVerified === true ||
    match?.venue_verified === true;

  const isIndia = normalizeCountry(country) === "india";

  if (match?.source === "LOCAL_MONGODB") {
    return venueVerified && isIndia && Boolean(venueName);
  }

  return isIndia && Boolean(venueName);
};

// =========================================
// FORMAT LOCAL MATCH SCORE
// =========================================

const formatLocalScore = (innings = {}) => {
  if (!innings || innings.runs === undefined) {
    return null;
  }

  return `${innings.runs ?? 0}/${innings.wickets ?? 0} (${innings.overs ?? 0}.${innings.balls ?? 0})`;
};

// =========================================
// NORMALIZE LOCAL MATCH
// =========================================

const normalizeLocalMatch = (match) => {
  const inningsScores = match.inningsScores || [];
  const currentInnings = Number(match.currentInnings) || 1;

  const homeInnings =
    inningsScores[0] ||
    (currentInnings === 1 ? match.score : null);

  const awayInnings =
    inningsScores[1] ||
    (currentInnings === 2 ? match.score : null);

  return {
    id: String(match._id),

    home: {
      name: match.teamA?.name || "Team A",
      short_name: match.teamA?.shortName || "",
    },

    away: {
      name: match.teamB?.name || "Team B",
      short_name: match.teamB?.shortName || "",
    },

    home_score: formatLocalScore(homeInnings),
    away_score: formatLocalScore(awayInnings),

    status: String(match.status || "SCHEDULED").toLowerCase(),

    kickoff_utc: match.startTime || null,

    format: match.matchType || "Cricket",

    competition: {
      name: match.matchType || "Local Demo Match",
    },

    venue: match.venue || "",
    city: match.city || "",
    country: match.country || "",
    venueVerified: match.venueVerified === true,

    source: "LOCAL_MONGODB",
  };
};

// =========================================
// GROUP MATCHES BY STATUS
// =========================================

const groupMatchesByStatus = (matches) => {
  const live = [];
  const upcoming = [];
  const completed = [];

  for (const match of matches) {
    const status = String(match.status || "").toLowerCase();

    if (["live", "in_progress", "ongoing"].includes(status)) {
      live.push(match);
    } else if (
      ["completed", "finished", "ended", "abandoned"].includes(status)
    ) {
      completed.push(match);
    } else {
      upcoming.push(match);
    }
  }

  return {
    total: live.length + upcoming.length + completed.length,
    live,
    upcoming,
    completed,
  };
};

// =========================================
// GET LOCAL MATCHES FROM MONGODB
// =========================================

const getLocalMatchesFallback = async () => {
  const matches = await Match.find().sort({
    createdAt: -1,
  });

  const normalizedMatches = matches.map(normalizeLocalMatch);

  return groupMatchesByStatus(normalizedMatches);
};

// =========================================
// GET LOCAL INDIA TEAM MATCHES
// =========================================

const getLocalIndiaMatchesFallback = async () => {
  const matches = await Match.find().sort({
    createdAt: -1,
  });

  const normalizedMatches = matches
    .map(normalizeLocalMatch)
    .filter(isIndiaMatch);

  return {
    ...groupMatchesByStatus(normalizedMatches),
    team: "India",
    teamCode: "IND",
  };
};

// =========================================
// GET VERIFIED LOCAL INDIA VENUE MATCHES
// =========================================

const getLocalIndiaVenuesFallback = async () => {
  const matches = await Match.find({
    country: { $regex: /^india$/i },
    venueVerified: true,
  }).sort({
    createdAt: -1,
  });

  const normalizedMatches = matches
    .map(normalizeLocalMatch)
    .filter(isVerifiedIndianVenue);

  return groupMatchesByStatus(normalizedMatches);
};

// =========================================
// CHECK PROVIDER ERROR AND APPLY COOLDOWN
// =========================================

const applyProviderCooldown = (errorMessage) => {
  const lowerMessage = String(errorMessage || "").toLowerCase();

  const quotaExceeded =
    lowerMessage.includes("quota") ||
    lowerMessage.includes("rate limit") ||
    lowerMessage.includes("too many requests") ||
    lowerMessage.includes("429");

  providerCooldownUntil =
    Date.now() +
    (quotaExceeded ? QUOTA_COOLDOWN : GENERAL_COOLDOWN);

  return quotaExceeded;
};

// =========================================
// GET WORLDWIDE LIVE, UPCOMING AND COMPLETED
// =========================================

const getCricketMatches = async (req, res) => {
  try {
    const date =
      req.query.date || new Date().toISOString().slice(0, 10);

    if (Date.now() < providerCooldownUntil) {
      const fallbackData = await getLocalMatchesFallback();

      return res.status(200).json({
        success: true,
        message:
          "Showing saved matches because SportScore is temporarily unavailable.",
        date,
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: fallbackData,
      });
    }

    try {
      const matches = await getCurrentMatches(date);

      providerCooldownUntil = 0;

      return res.status(200).json({
        success: true,
        message: "Cricket matches fetched successfully.",
        date,
        source: "SPORTSCORE_API",
        provider: "SPORTSCORE",
        fallback: false,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: matches,
      });
    } catch (providerError) {
      const errorMessage = providerError.message || "";

      console.error("SportScore Provider Error:", errorMessage);

      const quotaExceeded = applyProviderCooldown(errorMessage);

      const fallbackData = await getLocalMatchesFallback();

      return res.status(200).json({
        success: true,
        message: quotaExceeded
          ? "SportScore request limit reached. Showing saved local matches."
          : "SportScore API unavailable. Showing saved local matches.",
        date,
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: fallbackData,
      });
    }
  } catch (error) {
    console.error("Get Cricket Matches Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch cricket matches.",
    });
  }
};

// =========================================
// GET INDIA TEAM MATCHES WORLDWIDE
// =========================================

const getIndiaCricketMatches = async (req, res) => {
  try {
    const date =
      req.query.date || new Date().toISOString().slice(0, 10);

    if (Date.now() < providerCooldownUntil) {
      const fallbackData = await getLocalIndiaMatchesFallback();

      return res.status(200).json({
        success: true,
        message:
          "Showing saved India matches because SportScore is temporarily unavailable.",
        date,
        team: "India",
        teamCode: "IND",
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: fallbackData,
      });
    }

    try {
      const matches = await getIndiaMatches(date);

      providerCooldownUntil = 0;

      return res.status(200).json({
        success: true,
        message: "India team matches fetched successfully.",
        date,
        team: "India",
        teamCode: "IND",
        source: "SPORTSCORE_API",
        provider: "SPORTSCORE",
        fallback: false,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: matches,
      });
    } catch (providerError) {
      const errorMessage = providerError.message || "";

      console.error("India SportScore Provider Error:", errorMessage);

      const quotaExceeded = applyProviderCooldown(errorMessage);

      const fallbackData = await getLocalIndiaMatchesFallback();

      return res.status(200).json({
        success: true,
        message: quotaExceeded
          ? "SportScore request limit reached. Showing saved India matches."
          : "SportScore API unavailable. Showing saved India matches.",
        date,
        team: "India",
        teamCode: "IND",
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: fallbackData,
      });
    }
  } catch (error) {
    console.error("Get India Cricket Matches Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch India cricket matches.",
    });
  }
};

// =========================================
// GET MATCHES PLAYED AT VERIFIED INDIAN VENUES
// =========================================

const getIndiaVenuesMatches = async (req, res) => {
  try {
    const date =
      req.query.date || new Date().toISOString().slice(0, 10);

    const localMatches = await getLocalIndiaVenuesFallback();

    if (Date.now() < providerCooldownUntil) {
      return res.status(200).json({
        success: true,
        message:
          "Showing verified Indian venue matches from saved local data because SportScore is temporarily unavailable.",
        date,
        country: "India",
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: localMatches,
      });
    }

    try {
      const providerMatches = await getCurrentMatches(date);

      providerCooldownUntil = 0;

      const providerLive = (providerMatches?.live || []).filter(
        isVerifiedIndianVenue
      );

      const providerUpcoming = (
        providerMatches?.upcoming || []
      ).filter(isVerifiedIndianVenue);

      const providerCompleted = (
        providerMatches?.completed || []
      ).filter(isVerifiedIndianVenue);

      const combinedMatches = [
        ...providerLive,
        ...providerUpcoming,
        ...providerCompleted,
        ...localMatches.live,
        ...localMatches.upcoming,
        ...localMatches.completed,
      ];

      const data = groupMatchesByStatus(combinedMatches);

      return res.status(200).json({
        success: true,
        message: "Verified Indian venue matches fetched successfully.",
        date,
        country: "India",
        source: "MIXED",
        provider: "SPORTSCORE",
        fallback: false,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data,
      });
    } catch (providerError) {
      const errorMessage = providerError.message || "";

      console.error("India Venues SportScore Error:", errorMessage);

      const quotaExceeded = applyProviderCooldown(errorMessage);

      return res.status(200).json({
        success: true,
        message: quotaExceeded
          ? "SportScore request limit reached. Showing verified local Indian venue matches."
          : "SportScore API unavailable. Showing verified local Indian venue matches.",
        date,
        country: "India",
        source: "LOCAL_MONGODB",
        provider: "SPORTSCORE",
        fallback: true,
        attribution: {
          name: "SportScore",
          url: "https://sportscore.com",
        },
        data: localMatches,
      });
    }
  } catch (error) {
    console.error("Get India Venues Matches Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch India venue matches.",
    });
  }
};

// =========================================
// GET LIVE MATCH STATE
// =========================================

const getCricketMatchState = async (req, res) => {
  try {
    const { matchId } = req.params;

    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: "Match ID is required.",
      });
    }

    const state = await getMatchState(matchId);

    return res.status(200).json({
      success: true,
      message: "Match state fetched successfully.",
      provider: "SPORTSCORE",
      attribution: {
        name: "SportScore",
        url: "https://sportscore.com",
      },
      data: state,
    });
  } catch (error) {
    console.error("Get Match State Error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch match state.",
    });
  }
};

// =========================================
// GET MATCH SCORECARD
// =========================================

const getCricketMatchScorecard = async (req, res) => {
  try {
    const { matchId } = req.params;

    if (!matchId) {
      return res.status(400).json({
        success: false,
        message: "Match ID is required.",
      });
    }

    const scorecard = await getMatchScorecard(matchId);

    return res.status(200).json({
      success: true,
      message: "Match scorecard fetched successfully.",
      provider: "SPORTSCORE",
      attribution: {
        name: "SportScore",
        url: "https://sportscore.com",
      },
      data: scorecard,
    });
  } catch (error) {
    console.error("Get Scorecard Error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch match scorecard.",
    });
  }
};

// =========================================
// GET OFFICIAL YOUTUBE CRICKET VIDEOS
// =========================================

const getOfficialCricketVideos = async (req, res) => {
  try {
    const homeTeam =
      typeof req.query.homeTeam === "string"
        ? req.query.homeTeam.trim()
        : "";

    const awayTeam =
      typeof req.query.awayTeam === "string"
        ? req.query.awayTeam.trim()
        : "";

    const videos = await searchOfficialCricketVideos({
      homeTeam,
      awayTeam,
      maxResults: 12,
    });

    return res.status(200).json({
      success: true,
      message: videos.message,
      data: {
        available: videos.available,
        videos: videos.videos || [],
        matchSpecific: videos.matchSpecific === true,
        sourceName:
          videos.sourceName ||
          "Verified Official YouTube Channels",
      },
    });
  } catch (error) {
    console.error(
      "Get Official Cricket Videos Error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Unable to fetch official cricket videos.",
      data: {
        available: false,
        videos: [],
      },
    });
  }
};

// =========================================
// EXPORT CONTROLLERS
// =========================================

module.exports = {
  getCricketMatches,
  getIndiaCricketMatches,
  getIndiaVenuesMatches,
  getCricketMatchState,
  getCricketMatchScorecard,
  getOfficialCricketVideos,
};
