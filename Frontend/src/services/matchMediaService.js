
import API from "./api";

// Fetch official media for any match
export const getMatchMedia = async (matchId) => {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  const response = await API.get(
    `/matches/${encodeURIComponent(matchId)}/media`
  );

  return response.data;
};

// Automatically find an official YouTube live stream
export const getAutoYouTubeLive = async (
  matchId,
  homeTeam,
  awayTeam
) => {
  if (!matchId || !homeTeam || !awayTeam) {
    throw new Error("Match ID and both team names are required.");
  }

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
};

// Admin: Add or update official match media
export const updateMatchMedia = async (matchId, mediaData) => {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  const response = await API.put(
    `/matches/${encodeURIComponent(matchId)}/media`,
    mediaData
  );

  return response.data;
};
