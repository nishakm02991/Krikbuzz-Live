
import API from "./api";

// Fetch official media for any match
export const getMatchMedia = async (matchId) => {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  try {
    const response = await API.get(
      `/matches/${encodeURIComponent(matchId)}/media`
    );

    return response.data;
  } catch (error) {
    console.error(
      "Get Match Media Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// Automatically find an official YouTube live stream
export const getAutoYouTubeLive = async (
  matchId,
  homeTeam,
  awayTeam
) => {
  if (!matchId || !homeTeam || !awayTeam) {
    throw new Error(
      "Match ID and both team names are required."
    );
  }

  try {
    const response = await API.get(
      `/matches/${encodeURIComponent(matchId)}/youtube-live`,
      {
        params: {
          homeTeam,
          awayTeam,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Auto YouTube Live Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// Fetch official match videos or latest general cricket videos
export const getOfficialCricketVideos = async (
  homeTeam = "",
  awayTeam = "",
  maxResults = 12
) => {
  try {
    const response = await API.get(
      "/cricket/youtube/videos",
      {
        params: {
          homeTeam,
          awayTeam,
          maxResults,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error(
      "Official Cricket Videos Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// Admin: Add or update official match media
export const updateMatchMedia = async (
  matchId,
  mediaData
) => {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  try {
    const response = await API.put(
      `/matches/${encodeURIComponent(matchId)}/media`,
      mediaData
    );

    return response.data;
  } catch (error) {
    console.error(
      "Update Match Media Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};
