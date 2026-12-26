
const BASE_URL = "https://sportscore.com/api/v1";
const USER_AGENT = "KrikbuzzLive/1.0";

const cache = new Map();
const pending = new Map();

const CACHE_TTL = 30 * 1000;

const normalizeText = (value) =>
  String(value || "").trim().toLowerCase();

const getSlug = (match) =>
  match?.slug ||
  match?.match_slug ||
  match?.url?.split("/").filter(Boolean).pop() ||
  "";

const getProviderId = (match) =>
  match?.id || match?.match_id || getSlug(match);

const makeMatchId = (match) => {
  const slug = getSlug(match);
  return slug ? `sportscore_${slug}` : `sportscore_${getProviderId(match)}`;
};

const unwrap = (data) =>
  data?.data || data?.result || data?.response || data || {};

const extractMatches = (payload) => {
  const data = unwrap(payload);

  if (Array.isArray(data)) return data;

  for (const key of [
    "matches",
    "fixtures",
    "results",
    "events",
    "live",
    "items",
  ]) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  if (Array.isArray(payload?.matches)) return payload.matches;
  if (Array.isArray(payload?.fixtures)) return payload.fixtures;

  return [];
};

async function fetchSportScore(path, ttl = CACHE_TTL) {
  const url = `${BASE_URL}${path}`;
  const cached = cache.get(url);

  if (cached && Date.now() - cached.time < ttl) {
    return cached.data;
  }

  if (pending.has(url)) return pending.get(url);

  const request = (async () => {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(
        `SportScore API HTTP ${response.status}: ${response.statusText}`
      );
    }

    const result = await response.json();

    if (result?.success === false || result?.error) {
      throw new Error(
        result?.message || result?.error || "SportScore API request failed."
      );
    }

    cache.set(url, {
      time: Date.now(),
      data: result,
    });

    return result;
  })();

  pending.set(url, request);

  try {
    return await request;
  } finally {
    pending.delete(url);
  }
}

const normalizeStatus = (match) => {
  const status = normalizeText(match?.status);
  const statusText = normalizeText(match?.status_text);

  if (
    ["completed", "finished", "ended", "result", "ft"].includes(status) ||
    statusText.includes("finished") ||
    statusText.includes("match over")
  ) {
    return "completed";
  }

  if (
    ["live", "in_play", "in-progress", "in_progress", "ongoing"].includes(
      status
    )
  ) {
    return "live";
  }

  if (
    ["cancelled", "canceled", "abandoned", "postponed"].includes(status)
  ) {
    return "completed";
  }

  return "upcoming";
};

const normalizeTeam = (team, fallbackName) => {
  if (typeof team === "string") {
    return { name: team, short_name: team };
  }

  return {
    name:
      team?.name ||
      team?.team_name ||
      team?.title ||
      fallbackName,
    short_name:
      team?.short_name ||
      team?.shortName ||
      team?.code ||
      "",
    logo:
      team?.logo ||
      team?.image ||
      team?.image_url ||
      null,
  };
};

const normalizeMatch = (match) => {
  const home = normalizeTeam(
    match?.home || match?.home_team || match?.teamA,
    "Team A"
  );

  const away = normalizeTeam(
    match?.away || match?.away_team || match?.teamB,
    "Team B"
  );

  const score = {
    home: match?.home_score ?? match?.score?.home ?? null,
    away: match?.away_score ?? match?.score?.away ?? null,
  };

  const innings = match?.cricket || {};

  if (score.home == null && innings.home) {
    score.home = innings.home;
  }

  if (score.away == null && innings.away) {
    score.away = innings.away;
  }

  const competition =
    match?.competition?.name ||
    match?.competition_name ||
    match?.league?.name ||
    match?.league ||
    "Cricket";

  const slug = getSlug(match);

  return {
    id: makeMatchId(match),
    provider: "SPORTSCORE",
    provider_match_id: match?.id || match?.match_id || null,
    match_slug: slug,

    home,
    away,

    home_score: match?.home_score ?? null,
    away_score: match?.away_score ?? null,

    score,
    linescore: score,

    status: normalizeStatus(match),
    status_text: match?.status_text || "",

    kickoff_utc:
      match?.time ||
      match?.start_time ||
      match?.date ||
      match?.kickoff_utc ||
      null,

    format: match?.format || match?.match_type || "Cricket",

    competition: { name: competition },
    league: competition,

    venue:
      typeof match?.venue === "object"
        ? match.venue?.name || ""
        : match?.venue || "",

    city: match?.venue_city || match?.city || "",

    country:
      match?.country?.name ||
      match?.country ||
      match?.venue_country ||
      "",

    venueVerified: false,

    result: match?.result || null,
    coverage_mlive: match?.coverage_mlive === true,
    source: "SPORTSCORE_API",
  };
};

const groupMatches = (matches) => {
  const unique = new Map();

  for (const match of matches) {
    if (!match?.id || !match?.match_slug) continue;

    const key = match.match_slug.toLowerCase();
    const previous = unique.get(key);

    if (!previous || match.status === "live") {
      unique.set(key, match);
    }
  }

  const live = [];
  const upcoming = [];
  const completed = [];

  for (const match of unique.values()) {
    if (match.status === "live") {
      live.push(match);
    } else if (match.status === "completed") {
      completed.push(match);
    } else {
      upcoming.push(match);
    }
  }

  return {
    total: live.length + upcoming.length + completed.length,
    live,
    upcoming,
    completed,
  };
};

const getCurrentMatches = async (date) => {
  if (!date) {
    throw new Error("Match date is required.");
  }

  const [liveResponse, fixtureResponse] = await Promise.all([
    fetchSportScore("/cricket/live/"),
    fetchSportScore(
      `/fixtures/?sport=cricket&date=${encodeURIComponent(date)}`
    ),
  ]);

  const liveMatches = extractMatches(liveResponse);
  const fixtures = extractMatches(fixtureResponse);

  const normalized = [
    ...fixtures.map(normalizeMatch),
    ...liveMatches.map(normalizeMatch),
  ];

  return groupMatches(normalized);
};

const isIndiaTeam = (team) => {
  const name = normalizeText(
    typeof team === "string"
      ? team
      : team?.name || team?.short_name
  ).replace(/[^a-z0-9]/g, "");

  return [
    "india",
    "ind",
    "indiawomen",
    "indw",
    "indiaa",
    "indiau19",
    "indiaunder19",
  ].includes(name);
};

const getIndiaMatches = async (date) => {
  const matches = await getCurrentMatches(date);

  const filterIndia = (items) =>
    items.filter(
      (match) => isIndiaTeam(match.home) || isIndiaTeam(match.away)
    );

  const live = filterIndia(matches.live);
  const upcoming = filterIndia(matches.upcoming);
  const completed = filterIndia(matches.completed);

  return {
    total: live.length + upcoming.length + completed.length,
    live,
    upcoming,
    completed,
    team: "India",
    teamCode: "IND",
  };
};

const getMatchSlugFromId = (matchId) => {
  const value = String(matchId || "");

  if (value.startsWith("sportscore_")) {
    return value.slice("sportscore_".length);
  }

  return null;
};

// Correctly identifies not-out players.
const normalizeOutStatus = (player) => {
  if (typeof player?.out === "boolean") return player.out;
  if (typeof player?.is_out === "boolean") return player.is_out;
  if (typeof player?.isOut === "boolean") return player.isOut;

  const dismissal = normalizeText(player?.dismissal);

  if (
    !dismissal ||
    dismissal === "not out" ||
    dismissal === "batting" ||
    dismissal === "notout"
  ) {
    return false;
  }

  return true;
};

const normalizeExtras = (extras) => {
  if (typeof extras === "number") {
    return {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      total: extras,
    };
  }

  if (!extras || typeof extras !== "object") {
    return {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      total: 0,
    };
  }

  return {
    wides: extras.wides ?? 0,
    noBalls: extras.no_balls ?? extras.noBalls ?? 0,
    byes: extras.byes ?? 0,
    legByes: extras.leg_byes ?? extras.legByes ?? 0,
    total: extras.total ?? 0,
  };
};

const normalizeScorecardInnings = (innings = [], match = {}) => {
  if (!Array.isArray(innings)) return [];

  return innings.map((item, index) => {
    const batting = Array.isArray(item.batting) ? item.batting : [];
    const bowling = Array.isArray(item.bowling) ? item.bowling : [];

    const battingBalls = Number(item.batting_balls ?? 0);

    const isHomeInnings =
      item.team?.name === match?.home?.name ||
      item.batting_team?.name === match?.home?.name ||
      index === 0;

    const teamName =
      item.team?.name ||
      item.team_name ||
      item.batting_team?.name ||
      (isHomeInnings
        ? match?.home?.name
        : match?.away?.name) ||
      `Innings ${index + 1}`;

    const wickets =
      item.batting_wickets ??
      item.wickets ??
      item.total_wickets ??
      (isHomeInnings
        ? match?.cricket?.home?.wickets
        : match?.cricket?.away?.wickets) ??
      null;

    const runs =
      item.batting_runs ??
      item.runs ??
      item.total_runs ??
      (isHomeInnings
        ? match?.cricket?.home?.runs
        : match?.cricket?.away?.runs) ??
      null;

    const rawOvers = item.overs;

    const overs =
      rawOvers != null
        ? String(rawOvers)
        : item.batting_balls != null
          ? `${Math.floor(battingBalls / 6)}.${battingBalls % 6}`
          : null;

    const runRate =
      item.run_rate ??
      item.runRate ??
      (battingBalls > 0 && runs != null
        ? (Number(runs) / (battingBalls / 6)).toFixed(2)
        : null);

    return {
      id: item.id || item.innings_id || index + 1,
      name: teamName,
      runs,
      wickets,
      overs,

      batting: batting.map((player) => {
        const out = normalizeOutStatus(player);

        return {
          name: player.name || player.player_name || "Unknown",
          runs: player.runs ?? 0,
          balls: player.balls ?? player.balls_faced ?? 0,
          fours: player.fours ?? 0,
          sixes: player.sixes ?? 0,
          sr: player.sr ?? player.strike_rate ?? 0,
          out,
          isOut: out,
          dismissal: player.dismissal || (out ? "" : "not out"),
        };
      }),

      bowling: bowling.map((player) => ({
        name: player.name || player.player_name || "Unknown",
        overs: player.overs ?? "0",
        maidens: player.maidens ?? 0,
        runs: player.runs ?? player.runs_conceded ?? 0,
        wickets: player.wickets ?? 0,
        econ: player.econ ?? player.economy ?? 0,
      })),

      fallOfWickets: item.fall_of_wickets || [],
      extras: normalizeExtras(item.extras),
      runRate,
    };
  });
};

const getMatchDetails = async (matchId) => {
  const slug = getMatchSlugFromId(matchId);

  if (!slug) {
    throw new Error(
      "This match does not have a SportScore ID. Please open a current SportScore match."
    );
  }

  const response = await fetchSportScore(
    `/match/?sport=cricket&slug=${encodeURIComponent(slug)}`,
    20 * 1000
  );

  const data = unwrap(response);
  const match = data.match || data.fixture || data;

  if (!match || (!match.home && !match.away && !match.scorecard)) {
    throw new Error("SportScore match details are unavailable.");
  }

  return match;
};

const getMatchState = async (matchId) => {
  const match = await getMatchDetails(matchId);
  const normalized = normalizeMatch(match);

  return {
    matchId,
    state: match.status_text || match.status || "unknown",
    status: normalized.status,
    live: normalized.status === "live",
    available: true,
    match: normalized,
    source: "SPORTSCORE_API",
  };
};

const getMatchScorecard = async (matchId) => {
  const match = await getMatchDetails(matchId);

  const rawInnings =
    match?.scorecard?.innings ||
    match?.innings ||
    [];

  const innings = normalizeScorecardInnings(rawInnings, match);

  return {
    match: normalizeMatch(match),
    innings,
    scorecard: { innings },
    meta: {
      available: innings.length > 0,
      note:
        innings.length > 0
          ? ""
          : "SportScore has not supplied detailed innings data for this match yet.",
      source: "SPORTSCORE_API",
    },
    source: "SPORTSCORE_API",
    raw: match,
  };
};

module.exports = {
  getCurrentMatches,
  getIndiaMatches,
  getMatchState,
  getMatchScorecard,
};
