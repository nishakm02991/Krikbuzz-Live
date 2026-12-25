
import API from "./api";

// Get worldwide live, upcoming and completed matches
export const getCricketMatches = async (date) => {
  const response = await API.get("/cricket/matches", {
    params: date ? { date } : {},
  });

  return response.data;
};

// Get India team matches worldwide
export const getIndiaCricketMatches = async (date) => {
  const response = await API.get("/cricket/india-matches", {
    params: date ? { date } : {},
  });

  return response.data;
};

// Get matches played at verified Indian venues
export const getIndiaVenuesMatches = async (date) => {
  const response = await API.get("/cricket/india-venues", {
    params: date ? { date } : {},
  });

  return response.data;
};

// Get particular match live state
export const getCricketMatchState = async (matchId) => {
  const response = await API.get(
    `/cricket/matches/${encodeURIComponent(matchId)}/state`
  );

  return response.data;
};

// Get particular match scorecard
export const getCricketMatchScorecard = async (matchId) => {
  const response = await API.get(
    `/cricket/matches/${encodeURIComponent(matchId)}/scorecard`
  );

  return response.data;
};
