
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api";

// Historical Replay API instance
const replayAPI = axios.create({
  baseURL: `${API_BASE_URL}/cricket/replay`,
  headers: {
    "Content-Type": "application/json",
  },
  // Allow sufficient time for the first historical index build.
  timeout: 60000,
});

// Common error handler
const handleReplayError = (error, defaultMessage) => {
  console.error(defaultMessage, error);

  if (error.response) {
    throw new Error(
      error.response.data?.message ||
        `Server error (${error.response.status})`
    );
  }

  if (error.request) {
    if (error.code === "ECONNABORTED") {
      throw new Error(
        "Historical Replay request timed out. Please try again."
      );
    }

    throw new Error(
      "Unable to connect to Krikbuzz Live server. Please check whether the backend is running."
    );
  }

  throw new Error(error.message || defaultMessage);
};

// Fetch historical matches with search and pagination
export const getReplayMatches = async (
  search = "",
  page = 1,
  limit = 20
) => {
  try {
    const response = await replayAPI.get("/matches", {
      params: {
        search: String(search).trim(),
        page: Math.max(1, Number(page) || 1),
        limit: Math.min(50, Math.max(1, Number(limit) || 20)),
      },
    });

    console.log("Replay API URL:", response.config.url);
    console.log("Replay API Status:", response.status);
    console.log("Replay API Response:", response.data);

    if (!response.data?.success) {
      throw new Error(
        response.data?.message ||
          "Unable to fetch historical matches."
      );
    }

    const result = response.data.data;

    if (!result || !Array.isArray(result.matches)) {
      throw new Error(
        "Invalid historical archive response. Match list is missing."
      );
    }

    return response.data;
  } catch (error) {
    handleReplayError(
      error,
      "Get Historical Matches Error:"
    );
  }
};

// Fetch complete historical match details and ball-by-ball deliveries
export const getReplayMatchDetails = async (matchId) => {
  try {
    if (!matchId || !/^\d+$/.test(String(matchId))) {
      throw new Error("Invalid historical match ID.");
    }

    const response = await replayAPI.get(
      `/matches/${encodeURIComponent(String(matchId))}`
    );

    console.log("Replay Details Status:", response.status);
    console.log("Replay Details Response:", response.data);

    if (!response.data?.success) {
      throw new Error(
        response.data?.message ||
          "Unable to fetch match replay."
      );
    }

    if (
      !response.data.data?.match ||
      !Array.isArray(response.data.data?.innings)
    ) {
      throw new Error(
        "Invalid match replay details received from server."
      );
    }

    return response.data;
  } catch (error) {
    handleReplayError(
      error,
      "Get Historical Match Replay Error:"
    );
  }
};

export default replayAPI;
