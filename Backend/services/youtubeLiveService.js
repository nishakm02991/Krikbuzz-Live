
const CACHE_TTL = 5 * 60 * 1000;
const API_BASE = "https://www.googleapis.com/youtube/v3";

const cache = new Map();

function getOfficialChannelIds() {
  return (process.env.YOUTUBE_OFFICIAL_CHANNEL_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

function cleanTeamName(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, 80);
}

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
  const cacheKey = query.toLowerCase();

  const cached = cache.get(cacheKey);

  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  try {
    const searchUrl = new URL(`${API_BASE}/search`);

    searchUrl.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      eventType: "live",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      maxResults: "25",
      q: query,
      key: apiKey,
    }).toString();

    const searchResponse = await fetch(searchUrl);

    if (!searchResponse.ok) {
      const errorData = await searchResponse.json().catch(() => ({}));

      throw new Error(
        errorData?.error?.message || "YouTube search request failed."
      );
    }

    const searchData = await searchResponse.json();

    const approvedVideos = (searchData.items || []).filter((item) =>
      officialChannelIds.includes(item?.snippet?.channelId)
    );

    if (!approvedVideos.length) {
      const result = {
        available: false,
        message: "No live video found on the configured official channels.",
      };

      cache.set(cacheKey, { time: Date.now(), data: result });
      return result;
    }

    const videoIds = approvedVideos
      .map((item) => item?.id?.videoId)
      .filter(Boolean);

    const detailsUrl = new URL(`${API_BASE}/videos`);

    detailsUrl.search = new URLSearchParams({
      part: "snippet,status,liveStreamingDetails",
      id: videoIds.join(","),
      key: apiKey,
    }).toString();

    const detailsResponse = await fetch(detailsUrl);

    if (!detailsResponse.ok) {
      throw new Error("Unable to verify YouTube video details.");
    }

    const detailsData = await detailsResponse.json();

    const verifiedVideo = (detailsData.items || []).find((video) => {
      return (
        officialChannelIds.includes(video?.snippet?.channelId) &&
        video?.status?.embeddable === true &&
        video?.snippet?.liveBroadcastContent === "live"
      );
    });

    if (!verifiedVideo) {
      const result = {
        available: false,
        message: "No embeddable live video found on approved channels.",
      };

      cache.set(cacheKey, { time: Date.now(), data: result });
      return result;
    }

    const result = {
      available: true,
      videoId: verifiedVideo.id,
      videoUrl: `https://www.youtube.com/watch?v=${verifiedVideo.id}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${verifiedVideo.id}`,
      title: verifiedVideo.snippet.title,
      channelTitle: verifiedVideo.snippet.channelTitle,
      channelId: verifiedVideo.snippet.channelId,
      isOfficial: true,
      sourceName: "Verified Official YouTube Channel",
    };

    cache.set(cacheKey, { time: Date.now(), data: result });

    return result;
  } catch (error) {
    console.error("YouTube Live Search Error:", error.message);

    return {
      available: false,
      message: error.message || "YouTube live search failed.",
    };
  }
}

module.exports = {
  searchOfficialLiveVideo,
};
