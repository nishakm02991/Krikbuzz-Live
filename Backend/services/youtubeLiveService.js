
const CACHE_TTL = 5 * 60 * 1000;
const API_BASE = "https://www.googleapis.com/youtube/v3";

// YouTube Search quota protection
const YOUTUBE_SEARCH_COOLDOWN_MS = 24 * 60 * 60 * 1000;

let youtubeSearchBlockedUntil = 0;

const cache = new Map();

// Get configured official YouTube channels
function getOfficialChannelIds() {
  return (process.env.YOUTUBE_OFFICIAL_CHANNEL_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

// Clean team names
function cleanTeamName(value) {
  if (typeof value !== "string") return "";

  return value.trim().replace(/\s+/g, " ").slice(0, 80);
}

// Normalize text for matching
function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Common cricket team aliases
const TEAM_ALIASES = {
  india: ["ind"],
  australia: ["aus"],
  england: ["eng"],
  pakistan: ["pak"],
  "new zealand": ["nz"],
  "south africa": ["sa"],
  "sri lanka": ["sl"],
  bangladesh: ["ban"],
  "west indies": ["wi"],
  afghanistan: ["afg"],
  "united arab emirates": ["uae"],
  "united states": ["usa"],
  "united states of america": ["usa"],
  "uttar pradesh": ["up"],
  "mumbai indians": ["mi"],
  "chennai super kings": ["csk"],
  "royal challengers bengaluru": ["rcb"],
  "royal challengers bangalore": ["rcb"],
  "kolkata knight riders": ["kkr"],
  "delhi capitals": ["dc"],
  "rajasthan royals": ["rr"],
  "punjab kings": ["pbks"],
  "gujarat titans": ["gt"],
  "sunrisers hyderabad": ["srh"],
  "lucknow super giants": ["lsg"],
};

// Detect YouTube quota errors
function isYouTubeQuotaError(errorData, message = "") {
  const reasons = errorData?.error?.errors || [];

  const quotaReason = reasons.some((item) =>
    ["quotaExceeded", "dailyLimitExceeded"].includes(item?.reason)
  );

  const quotaMessage =
    /quota.*exceed|exceed.*quota|daily limit/i.test(message);

  return quotaReason || quotaMessage;
}

// Check whether Search API is temporarily blocked
function isYouTubeSearchBlockedError(error) {
  return (
    error?.code === "YOUTUBE_SEARCH_QUOTA_BLOCKED" ||
    error?.code === "YOUTUBE_SEARCH_QUOTA_EXCEEDED"
  );
}

// Verify that a team name appears in the video metadata
function teamNameMatches(teamName, content) {
  const normalizedTeam = normalizeText(teamName);
  const normalizedContent = ` ${normalizeText(content)} `;

  if (!normalizedTeam) return false;

  const terms = [
    normalizedTeam,
    ...(TEAM_ALIASES[normalizedTeam] || []),
  ];

  return terms.some((term) => {
    const normalizedTerm = normalizeText(term);

    return normalizedTerm
      ? normalizedContent.includes(` ${normalizedTerm} `)
      : false;
  });
}

// Both team names must appear before a video is called match-specific
function isVideoForSelectedMatch(video, homeTeam, awayTeam) {
  const content = [
    video?.title,
    video?.description,
    video?.snippet?.title,
    video?.snippet?.description,
  ].join(" ");

  return (
    teamNameMatches(homeTeam, content) &&
    teamNameMatches(awayTeam, content)
  );
}

// Make YouTube API request with Search quota protection
async function youtubeRequest(endpoint, params) {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    throw new Error("YouTube API key is not configured.");
  }

  // Block Search requests while quota cooldown is active
  if (
    endpoint === "search" &&
    Date.now() < youtubeSearchBlockedUntil
  ) {
    const error = new Error(
      "YouTube Search quota protection is active. Search requests are temporarily paused."
    );

    error.code = "YOUTUBE_SEARCH_QUOTA_BLOCKED";

    throw error;
  }

  const url = new URL(`${API_BASE}/${endpoint}`);

  url.search = new URLSearchParams({
    ...params,
    key: apiKey,
  }).toString();

  const response = await fetch(url);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));

    const errorMessage =
      errorData?.error?.message ||
      "YouTube API request failed.";

    // Activate cooldown only for exhausted Search quota
    if (
      endpoint === "search" &&
      isYouTubeQuotaError(errorData, errorMessage)
    ) {
      youtubeSearchBlockedUntil =
        Date.now() + YOUTUBE_SEARCH_COOLDOWN_MS;

      console.error(
        "YouTube Search daily quota exhausted. Search API paused for 24 hours."
      );

      const error = new Error(
        "YouTube daily Search quota exhausted. Official video search is temporarily paused."
      );

      error.code = "YOUTUBE_SEARCH_QUOTA_EXCEEDED";

      throw error;
    }

    throw new Error(errorMessage);
  }

  return response.json();
}

// Cache helpers
function getCached(key) {
  const item = cache.get(key);

  if (item && Date.now() - item.time < CACHE_TTL) {
    return item.data;
  }

  if (item) {
    cache.delete(key);
  }

  return null;
}

function setCached(key, data) {
  cache.set(key, {
    time: Date.now(),
    data,
  });
}

// Verify official channel and embeddable status
async function verifyOfficialVideos(searchItems, officialChannelIds) {
  const videoIds = (searchItems || [])
    .filter((item) =>
      officialChannelIds.includes(item?.snippet?.channelId)
    )
    .map((item) => item?.id?.videoId)
    .filter(Boolean);

  const uniqueIds = [...new Set(videoIds)];

  if (!uniqueIds.length) {
    return [];
  }

  const detailsData = await youtubeRequest("videos", {
    part: "snippet,status,contentDetails",
    id: uniqueIds.join(","),
  });

  return (detailsData.items || [])
    .filter(
      (video) =>
        officialChannelIds.includes(video?.snippet?.channelId) &&
        video?.status?.embeddable === true
    )
    .map((video) => ({
      videoId: video.id,

      videoUrl: `https://www.youtube.com/watch?v=${video.id}`,

      embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,

      title: video.snippet?.title || "Official Cricket Video",

      description: video.snippet?.description || "",

      channelTitle: video.snippet?.channelTitle || "",

      channelId: video.snippet?.channelId || "",

      thumbnail:
        video.snippet?.thumbnails?.high?.url ||
        video.snippet?.thumbnails?.medium?.url ||
        video.snippet?.thumbnails?.default?.url ||
        "",

      publishedAt: video.snippet?.publishedAt || "",

      duration: video.contentDetails?.duration || "",

      isOfficial: true,

      sourceName: "Verified Official YouTube Channel",
    }));
}

// Search official live stream for selected match
async function searchOfficialLiveVideo({ homeTeam, awayTeam }) {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return {
      available: false,
      message: "YouTube API key is not configured.",
    };
  }

  const officialChannelIds = getOfficialChannelIds();

  if (!officialChannelIds.length) {
    return {
      available: false,
      message: "Verified official YouTube channels are not configured yet.",
    };
  }

  const home = cleanTeamName(homeTeam);
  const away = cleanTeamName(awayTeam);

  if (!home || !away) {
    return {
      available: false,
      message: "Both team names are required.",
    };
  }

  const query = `${home} vs ${away} cricket live`;

  const cacheKey = `live:v2:${query.toLowerCase()}`;

  const cached = getCached(cacheKey);

  if (cached) {
    return cached;
  }

  try {
    const searchData = await youtubeRequest("search", {
      part: "snippet",
      type: "video",
      eventType: "live",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      maxResults: "25",
      q: query,
    });

    const verifiedVideos = await verifyOfficialVideos(
      searchData.items,
      officialChannelIds
    );

    const relevantVideos = verifiedVideos.filter((video) =>
      isVideoForSelectedMatch(video, home, away)
    );

    const verifiedVideo = relevantVideos[0];

    if (!verifiedVideo) {
      const result = {
        available: false,
        message:
          "No verified official live stream found for this selected match.",
      };

      setCached(cacheKey, result);

      return result;
    }

    const result = {
      available: true,
      ...verifiedVideo,
    };

    setCached(cacheKey, result);

    return result;
  } catch (error) {
    if (!isYouTubeSearchBlockedError(error)) {
      console.error("YouTube Live Search Error:", error.message);
    }

    const result = {
      available: false,
      message: error.message || "YouTube live search failed.",
    };

    // Cache quota-related failure to avoid repeated processing
    if (isYouTubeSearchBlockedError(error)) {
      setCached(cacheKey, result);
    }

    return result;
  }
}

// Search general cricket videos sequentially
async function searchGeneralOfficialVideos(officialChannelIds) {
  const allItems = [];

  for (const channelId of officialChannelIds) {
    try {
      const result = await youtubeRequest("search", {
        part: "snippet",
        type: "video",
        channelId,
        videoEmbeddable: "true",
        videoSyndicated: "true",
        order: "date",
        maxResults: "5",
        q: "cricket",
      });

      allItems.push(...(result.items || []));
    } catch (error) {
      if (!isYouTubeSearchBlockedError(error)) {
        console.error(
          "Official channel search failed:",
          error.message || "Unknown error"
        );
      }

      // Stop searching more channels after quota exhaustion
      if (isYouTubeSearchBlockedError(error)) {
        break;
      }
    }
  }

  return allItems;
}

// Search match-specific videos first.
// If unavailable, show general official cricket videos.
async function searchOfficialCricketVideos({
  homeTeam,
  awayTeam,
  maxResults = 12,
} = {}) {
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return {
      available: false,
      videos: [],
      matchSpecific: false,
      message: "YouTube API key is not configured.",
    };
  }

  const officialChannelIds = getOfficialChannelIds();

  if (!officialChannelIds.length) {
    return {
      available: false,
      videos: [],
      matchSpecific: false,
      message: "Verified official YouTube channels are not configured yet.",
    };
  }

  const home = cleanTeamName(homeTeam);
  const away = cleanTeamName(awayTeam);

  const hasMatch = Boolean(home && away);

  const safeMaxResults = Math.min(
    Math.max(Number(maxResults) || 12, 1),
    25
  );

  const cacheKey = hasMatch
    ? `cricket:v2:${home}:${away}:${safeMaxResults}`.toLowerCase()
    : `cricket:general:v2:${safeMaxResults}`;

  const cached = getCached(cacheKey);

  if (cached) {
    return cached;
  }

  try {
    let videos = [];
    let matchSpecific = false;

    // STEP 1: Search selected match videos
    if (hasMatch) {
      const matchSearch = await youtubeRequest("search", {
        part: "snippet",
        type: "video",
        videoEmbeddable: "true",
        videoSyndicated: "true",
        order: "date",
        maxResults: "25",
        q: `${home} vs ${away} cricket highlights`,
      });

      const verifiedMatchSearchVideos = await verifyOfficialVideos(
        matchSearch.items,
        officialChannelIds
      );

      // Reject unrelated match videos
      const relevantMatchVideos = verifiedMatchSearchVideos.filter(
        (video) => isVideoForSelectedMatch(video, home, away)
      );

      if (relevantMatchVideos.length) {
        videos = relevantMatchVideos.map((video) => ({
          ...video,
          isGeneral: false,
          isMatchSpecific: true,
        }));

        matchSpecific = true;
      }
    }

    // STEP 2: Fallback to general official cricket videos
    if (!videos.length) {
      const generalSearchItems =
        await searchGeneralOfficialVideos(officialChannelIds);

      const generalVideos = await verifyOfficialVideos(
        generalSearchItems,
        officialChannelIds
      );

      // Remove duplicate videos
      const uniqueVideos = [
        ...new Map(
          generalVideos.map((video) => [video.videoId, video])
        ).values(),
      ];

      // Latest videos first
      uniqueVideos.sort(
        (a, b) =>
          new Date(b.publishedAt || 0).getTime() -
          new Date(a.publishedAt || 0).getTime()
      );

      videos = uniqueVideos.map((video) => ({
        ...video,
        isGeneral: true,
        isMatchSpecific: false,
      }));
    }

    const finalVideos = videos.slice(0, safeMaxResults);

    const result = {
      available: finalVideos.length > 0,

      videos: finalVideos,

      matchSpecific,

      sourceName: "Verified Official YouTube Channels",

      message: finalVideos.length
        ? matchSpecific
          ? "Official videos found for this match."
          : "Showing latest general official cricket videos."
        : "No embeddable videos found on configured official channels.",
    };

    setCached(cacheKey, result);

    return result;
  } catch (error) {
    if (!isYouTubeSearchBlockedError(error)) {
      console.error("YouTube Cricket Videos Error:", error.message);
    }

    const result = {
      available: false,
      videos: [],
      matchSpecific: false,
      sourceName: "Verified Official YouTube Channels",
      message:
        error.message || "YouTube cricket video search failed.",
    };

    // Cache quota-related failure
    if (isYouTubeSearchBlockedError(error)) {
      setCached(cacheKey, result);
    }

    return result;
  }
}

module.exports = {
  searchOfficialLiveVideo,
  searchOfficialCricketVideos,
};
