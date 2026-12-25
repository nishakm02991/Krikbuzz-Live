
import API from "./api";

// Search cricket players
export const searchPlayers = async (name) => {
  const response = await API.get("/players/search", {
    params: { name },
  });

  return response.data;
};

// Get individual player profile
export const getPlayerProfile = async (playerId) => {
  const response = await API.get(
    `/players/${encodeURIComponent(playerId)}`
  );

  return response.data;
};
