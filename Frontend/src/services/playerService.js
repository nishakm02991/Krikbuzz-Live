import API from "./api";

// Search cricket players by name
export const searchPlayers = async (playerName) => {
  try {
    const response = await API.get("/players/search", {
      params: {
        name: playerName.trim(),
      },
    });

    return response;
  } catch (error) {
    console.error(
      "Search Players Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// Get player profile by ID
export const getPlayerProfile = async (playerId) => {
  try {
    if (!playerId) {
      throw new Error("Player ID is required.");
    }

    const response = await API.get(
      `/players/${encodeURIComponent(playerId)}`
    );

    return response;
  } catch (error) {
    console.error(
      "Get Player Profile Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};