import API from "./api";

// Get Top Fans Leaderboard
export const getLeaderboard = async () => {
  const response = await API.get("/leaderboard");
  return response.data;
};