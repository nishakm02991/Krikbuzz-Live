
const BASE_URL = "https://api.bigballsdata.com/v1/cricket";
const PLAYER_BASE_URL = "https://api.bigballsdata.com/v1";

const API_VERSION = "2026-11-09";

// ========================================
// SMART API CACHE
// ========================================

const apiCache = new Map();
const pendingRequests = new Map();

const CACHE_TTL = {
  matches: 60 * 1000,
  matchState: 10 * 1000,
  scorecard: 5 * 60 * 1000,
  playerSearch: 10 * 60 * 1000,
  playerProfile: 30 * 60 * 1000,
};

const STALE_CACHE_TIME = 24 * 60 * 60 * 1000;
const MATCH_STATE_CONCURRENCY = 5;
const DUPLICATE_MATCH_WINDOW = 10 * 60 * 1000;

// ========================================
// CACHE HANDLER
// ========================================

async function getCachedData(key, ttl, fetchFunction) {
  const now = Date.now();
  const cached = apiCache.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  const requestPromise = (async () => {
    try {
      const value = await fetchFunction();

      apiCache.set(key, {
        value,
        expiresAt: Date.now() + ttl,
        staleUntil: Date.now() + STALE_CACHE_TIME,
      });

      if (apiCache.size > 500) {
        for (const [cacheKey, cacheValue] of apiCache.entries()) {
          if (cacheValue.staleUntil < Date.now()) {
            apiCache.delete(cacheKey);
          }
        }
      }

      return value;
    } catch (error) {
      const staleCache = apiCache.get(key);

      if (staleCache && staleCache.staleUntil > Date.now()) {
        console.warn(
          `Using stale API cache for ${key}:`,
          error.message
        );

        return staleCache.value;
      }

      throw error;
    } finally {
      pendingRequests.delete(key);
    }
  })();

  pendingRequests.set(key, requestPromise);

  return requestPromise;
}

// ========================================
// COMMON API REQUEST HANDLER
// ========================================

async function makeApiRequest(url, errorPrefix) {
  const API_KEY = process.env.CRICKET_API_KEY;

  if (!API_KEY) {
    throw new Error("CRICKET_API_KEY is missing from Backend .env");
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      Accept: "application/json",
      "Bbs-Version": API_VERSION,
    },
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(`${errorPrefix}: Invalid JSON response`);
  }

  if (!response.ok) {
    throw new Error(
      result?.error?.message ||
      result?.message ||
      `${errorPrefix}: ${response.status}`
    );
  }

  return result;
}

async function cricketApiRequest(endpoint) {
  return makeApiRequest(
    `${BASE_URL}${endpoint}`,
    "Cricket API error"
  );
}

async function playerApiRequest(endpoint) {
  return makeApiRequest(
    `${PLAYER_BASE_URL}${endpoint}`,
    "Cricket player API error"
  );
}

// ========================================
// MATCHES
// ========================================

async function getMatchesByDate(date, limit = 200) {
  const safeDate = String(date || "").trim();

  if (!safeDate) {
    throw new Error("Match date is required.");
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 200, 1),
    200
  );

  const cacheKey = `matches:${safeDate}:${safeLimit}`;

  return getCachedData(
    cacheKey,
    CACHE_TTL.matches,
    async () => {
      const result = await cricketApiRequest(
        `/matches?date=${encodeURIComponent(safeDate)}&limit=${safeLimit}`
      );

      return Array.isArray(result.data) ? result.data : [];
    }
  );
}

// ========================================
// TEAM NAME HELPERS
// ========================================

function cleanTeamDisplayName(team) {
  const name =
    typeof team === "string"
      ? team
      : team?.name ||
        team?.short_name ||
        team?.shortName ||
        "";

  return String(name)
    .replace(/\s+uid-[a-z0-9-]+.*$/i, "")
    .trim();
}

function cleanTeamValue(team) {
  if (typeof team === "string") {
    return cleanTeamDisplayName(team);
  }

  if (!team || typeof team !== "object") {
    return team;
  }

  return {
    ...team,
    name: cleanTeamDisplayName(team),
  };
}

function normalizeTeamName(team) {
  return cleanTeamDisplayName(team)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isIndiaTeam(team) {
  const normalizedName = normalizeTeamName(team);

  const indiaAliases = [
    "india",
    "ind",
    "indiawomen",
    "indw",
    "indiaa",
    "indiau19",
    "indiaunder19",
  ];

  return indiaAliases.includes(normalizedName);
}

function isIndiaMatch(match) {
  return (
    isIndiaTeam(match?.home) ||
    isIndiaTeam(match?.away)
  );
}

// ========================================
// MATCH HELPERS
// ========================================

function getMatchUniqueKey(match) {
  const home = normalizeTeamName(match?.home);
  const away = normalizeTeamName(match?.away);

  if (!home || !away) {
    return match?.id || null;
  }

  const teams = [home, away].sort();

  // Team pair is used as the base key.
  // Actual duplicate verification also checks kickoff distance.
  return `${teams[0]}_${teams[1]}`;
}

function getMatchKickoff(match) {
  if (!match?.kickoff_utc) {
    return null;
  }

  const kickoff = new Date(match.kickoff_utc).getTime();

  return Number.isNaN(kickoff) ? null : kickoff;
}

function getMatchQuality(match) {
  let score = 0;

  const status = normalizeMatchStatus(match?.status);

  const statusPriority = {
    live: 4000,
    completed: 3000,
    upcoming: 2000,
    unknown: 1000,
  };

  score += statusPriority[status] || 0;

  if (match?.score) {
    score += 100;
  }

  if (match?.linescore) {
    score += 100;
  }

  const league = String(match?.league || "")
    .trim()
    .toLowerCase();

  const genericLeagues = [
    "",
    "t20i cricket",
    "test cricket",
    "odi cricket",
  ];

  if (!genericLeagues.includes(league)) {
    score += 50;
  }

  if (match?.home?.name && match?.away?.name) {
    score += 10;
  }

  return score;
}

function isSameMatch(first, second) {
  const firstKey = getMatchUniqueKey(first);
  const secondKey = getMatchUniqueKey(second);

  if (!firstKey || firstKey !== secondKey) {
    return false;
  }

  const firstKickoff = getMatchKickoff(first);
  const secondKickoff = getMatchKickoff(second);

  if (firstKickoff === null || secondKickoff === null) {
    return false;
  }

  return (
    Math.abs(firstKickoff - secondKickoff) <=
    DUPLICATE_MATCH_WINDOW
  );
}

// ========================================
// NORMALIZE MATCH STATUS
// ========================================

function normalizeMatchStatus(status) {
  const value = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");

  const liveStatuses = [
    "live",
    "in_progress",
    "in progress",
    "ongoing",
    "1st innings",
    "2nd innings",
    "innings_break",
    "innings break",
  ];

  const completedStatuses = [
    "completed",
    "complete",
    "finished",
    "finish",
    "result",
    "ended",
    "abandoned",
    "no_result",
    "no result",
    "cancelled",
    "canceled",
  ];

  const upcomingStatuses = [
    "scheduled",
    "not_started",
    "not started",
    "upcoming",
    "fixture",
    "delayed",
    "postponed",
  ];

  if (liveStatuses.includes(value)) {
    return "live";
  }

  if (completedStatuses.includes(value)) {
    return "completed";
  }

  if (upcomingStatuses.includes(value)) {
    return "upcoming";
  }

  return "unknown";
}

// ========================================
// REMOVE DUPLICATE MATCHES
// ========================================

function removeDuplicateMatches(matches) {
  const uniqueMatches = [];

  for (const originalMatch of matches || []) {
    if (!originalMatch?.id) {
      continue;
    }

    // Clean provider UID from team display names.
    const match = {
      ...originalMatch,
      home: cleanTeamValue(originalMatch.home),
      away: cleanTeamValue(originalMatch.away),
    };

    const kickoff = getMatchKickoff(match);
    const key = getMatchUniqueKey(match);

    // Keep records with missing identifiers/timing separately.
    if (!key || kickoff === null) {
      uniqueMatches.push(match);
      continue;
    }

    const duplicateIndex = uniqueMatches.findIndex(
      (existingMatch) => isSameMatch(existingMatch, match)
    );

    if (duplicateIndex === -1) {
      uniqueMatches.push(match);
      continue;
    }

    const existingMatch = uniqueMatches[duplicateIndex];

    // Prefer the record with the better status and richer data.
    if (getMatchQuality(match) > getMatchQuality(existingMatch)) {
      uniqueMatches[duplicateIndex] = match;
    }
  }

  return uniqueMatches;
}

// ========================================
// GROUP MATCHES BY STATUS
// ========================================

function groupMatchesByStatus(matches) {
  const live = [];
  const upcoming = [];
  const completed = [];

  for (const match of matches) {
    const status = normalizeMatchStatus(match.status);

    if (status === "live") {
      live.push({
        ...match,
        status: "live",
      });
    } else if (status === "upcoming") {
      upcoming.push({
        ...match,
        status: "upcoming",
      });
    } else if (status === "completed") {
      completed.push({
        ...match,
        status: "completed",
      });
    }
  }

  return {
    total: live.length + upcoming.length + completed.length,
    live,
    upcoming,
    completed,
  };
}

// ========================================
// MATCH STATE
// ========================================

async function getMatchState(matchId) {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  const cacheKey = `match-state:${matchId}`;

  return getCachedData(
    cacheKey,
    CACHE_TTL.matchState,
    async () => {
      const result = await cricketApiRequest(
        `/matches/${encodeURIComponent(matchId)}/state`
      );

      return {
        matchId: result.data?.match_id || matchId,
        state: result.data?.state || null,
        available: result.meta?.available === true,
        live: result.meta?.live === true,
        status: result.meta?.match_status || null,
      };
    }
  );
}

// ========================================
// REFRESH MATCH STATUS FROM PROVIDER
// ========================================

async function refreshMatchStatuses(matches) {
  const now = Date.now();
  const updatedMatches = new Array(matches.length);

  let nextIndex = 0;

  async function processNextMatch() {
    while (nextIndex < matches.length) {
      const index = nextIndex;
      nextIndex += 1;

      const match = matches[index];
      const kickoff = getMatchKickoff(match);

      const currentStatus = normalizeMatchStatus(
        match.status
      );

      if (
        !match.id ||
        kickoff === null ||
        kickoff > now
      ) {
        updatedMatches[index] = match;
        continue;
      }

      if (
        currentStatus === "completed" ||
        currentStatus === "live"
      ) {
        updatedMatches[index] = {
          ...match,
          status: currentStatus,
        };

        continue;
      }

      try {
        const matchState = await getMatchState(match.id);

        // Provider must explicitly confirm live.
        if (matchState.live === true) {
          updatedMatches[index] = {
            ...match,
            status: "live",
          };

          continue;
        }

        const refreshedStatus = normalizeMatchStatus(
          matchState.status
        );

        if (
          refreshedStatus === "completed" ||
          refreshedStatus === "upcoming"
        ) {
          updatedMatches[index] = {
            ...match,
            status: refreshedStatus,
          };

          continue;
        }

        updatedMatches[index] = match;
      } catch (error) {
        console.warn(
          `Unable to refresh status for match ${match.id}:`,
          error.message
        );

        updatedMatches[index] = match;
      }
    }
  }

  const workerCount = Math.min(
    MATCH_STATE_CONCURRENCY,
    matches.length
  );

  await Promise.all(
    Array.from(
      { length: workerCount },
      () => processNextMatch()
    )
  );

  return updatedMatches;
}

// ========================================
// CURRENT MATCHES
// ========================================

async function getCurrentMatches(date) {
  const allMatches = await getMatchesByDate(date);

  const uniqueMatches = removeDuplicateMatches(allMatches);

  const refreshedMatches = await refreshMatchStatuses(
    uniqueMatches
  );

  return groupMatchesByStatus(refreshedMatches);
}

// ========================================
// INDIA MATCHES
// ========================================

async function getIndiaMatches(date) {
  const allMatches = await getMatchesByDate(date);

  const uniqueMatches = removeDuplicateMatches(allMatches);

  const indiaMatches = uniqueMatches.filter(isIndiaMatch);

  const refreshedMatches = await refreshMatchStatuses(
    indiaMatches
  );

  return {
    ...groupMatchesByStatus(refreshedMatches),
    team: "India",
    teamCode: "IND",
  };
}

// ========================================
// SCORECARD
// ========================================

async function getMatchScorecard(matchId) {
  if (!matchId) {
    throw new Error("Match ID is required.");
  }

  const cacheKey = `scorecard:${matchId}`;

  return getCachedData(
    cacheKey,
    CACHE_TTL.scorecard,
    async () => {
      return cricketApiRequest(
        `/matches/${encodeURIComponent(matchId)}/scorecard`
      );
    }
  );
}

// ========================================
// PLAYER SEARCH HELPERS
// ========================================

function normalizePlayerName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function getPlayerName(player) {
  return (
    player?.name ||
    player?.full_name ||
    player?.player_name ||
    player?.display_name ||
    ""
  );
}

function isPlayerNameMatch(playerName, searchName) {
  const playerWords = normalizePlayerName(playerName);
  const searchWords = normalizePlayerName(searchName);

  if (!playerWords.length || !searchWords.length) {
    return false;
  }

  return searchWords.every((searchWord) =>
    playerWords.some((playerWord) =>
      playerWord.startsWith(searchWord)
    )
  );
}

// ========================================
// EXTRACT PLAYER ARRAY
// ========================================

function extractPlayerArray(result) {
  if (Array.isArray(result)) {
    return result;
  }

  const possibleArrays = [
    result?.data,
    result?.data?.players,
    result?.data?.results,
    result?.data?.items,
    result?.players,
    result?.results,
    result?.items,
  ];

  return possibleArrays.find(Array.isArray) || [];
}

// ========================================
// PLAYER SEARCH
// ========================================

async function searchCricketPlayers(name, limit = 20) {
  const searchName = String(name || "").trim();

  if (!searchName) {
    throw new Error("Player search name is required.");
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 20, 1),
    100
  );

  const cacheKey =
    `player-search:${searchName.toLowerCase()}:${safeLimit}`;

  return getCachedData(
    cacheKey,
    CACHE_TTL.playerSearch,
    async () => {
      const query = new URLSearchParams({
        sport: "cricket",
        name: searchName,
        limit: String(safeLimit),
      });

      const result = await playerApiRequest(
        `/players?${query.toString()}`
      );

      const apiPlayers = extractPlayerArray(result);

      const filteredPlayers = apiPlayers.filter((player) =>
        isPlayerNameMatch(
          getPlayerName(player),
          searchName
        )
      );

      console.log("PLAYER SEARCH:", searchName);
      console.log("API RESULTS:", apiPlayers.length);
      console.log("FILTERED RESULTS:", filteredPlayers.length);

      console.log(
        "PLAYER RESPONSE KEYS:",
        Object.keys(result || {})
      );

      console.log(
        "PLAYER DATA TYPE:",
        Array.isArray(result?.data)
          ? "array"
          : typeof result?.data
      );

      console.log(
        "PLAYER PAGINATION:",
        result?.pagination
      );

      console.log(
        "PLAYER META:",
        result?.meta
      );

      if (
        result?.data &&
        !Array.isArray(result.data) &&
        typeof result.data === "object"
      ) {
        console.log(
          "PLAYER DATA KEYS:",
          Object.keys(result.data)
        );
      }

      return filteredPlayers;
    }
  );
}

// ========================================
// PLAYER PROFILE
// ========================================

async function getCricketPlayerProfile(playerId) {
  if (!playerId) {
    throw new Error("Player ID is required.");
  }

  const cacheKey = `player-profile:${playerId}`;

  return getCachedData(
    cacheKey,
    CACHE_TTL.playerProfile,
    async () => {
      return cricketApiRequest(
        `/players/${encodeURIComponent(playerId)}`
      );
    }
  );
}

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getMatchesByDate,
  getCurrentMatches,
  getIndiaMatches,
  isIndiaMatch,
  getMatchState,
  getMatchScorecard,
  searchCricketPlayers,
  getCricketPlayerProfile,
};
