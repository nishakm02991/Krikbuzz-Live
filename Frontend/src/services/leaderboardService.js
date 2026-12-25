
import API from "./api";

// Get Global Leaderboard
export const getLeaderboard = async () => {
  const response = await API.get("/leaderboard");
  return response.data;
};
