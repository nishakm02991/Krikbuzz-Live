
import API from "./api";

// Get AI prediction for a match
export const getAIPrediction = async (matchId) => {
  const response = await API.get(
    `/ai-predictions/${encodeURIComponent(matchId)}`
  );

  return response.data;
};

// Get all available AI predictions
export const getAllAIPredictions = async () => {
  const response = await API.get("/ai-predictions");

  return response.data;
};
