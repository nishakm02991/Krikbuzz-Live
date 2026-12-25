
import API from "./api";

// Get AI Match Commentary
export const getAICommentary = async (matchId) => {
  const response = await API.get(
    `/ai/commentary/${encodeURIComponent(matchId)}`
  );

  return response.data;
};

// Ask Questions About Match
export const askMatch = async (matchId, question) => {
  const response = await API.post(
    `/ai/ask/${encodeURIComponent(matchId)}`,
    { question }
  );

  return response.data;
};
