
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data/cricsheet/t20s_json");

let matchIndex = null;

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function readMatchFile(matchId) {
  if (!/^\d+$/.test(String(matchId))) {
    throw new Error("Invalid Cricsheet match ID");
  }

  const filePath = path.join(DATA_DIR, `${matchId}.json`);

  if (!fs.existsSync(filePath)) {
    throw new Error("Historical match not found");
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function getEventName(event) {
  if (!event) return null;

  if (typeof event === "string") {
    return event;
  }

  return event.name || null;
}

function getMatchIndex() {
  if (matchIndex) return matchIndex;

  if (!fs.existsSync(DATA_DIR)) {
    throw new Error("Cricsheet data folder not found");
  }

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((file) => /^\d+\.json$/.test(file));

  matchIndex = [];

  for (const file of files) {
    try {
      const matchId = path.basename(file, ".json");

      const match = JSON.parse(
        fs.readFileSync(path.join(DATA_DIR, file), "utf8")
      );

      const info = match.info || {};
      const outcome = info.outcome || {};

      matchIndex.push({
        id: matchId,
        teams: Array.isArray(info.teams) ? info.teams : [],
        date: info.dates?.[0] || null,
        matchType: info.match_type || null,
        season: info.season || null,
        event: getEventName(info.event),
        venue: info.venue || info.city || null,
        winner: outcome.winner || null,
        result: outcome.by || null,
        inningsCount: Array.isArray(match.innings)
          ? match.innings.length
          : 0,
      });
    } catch (error) {
      // Skip invalid or unreadable JSON files.
    }
  }

  matchIndex.sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || ""))
  );

  return matchIndex;
}

function searchReplayMatches({
  search = "",
  page = 1,
  limit = 20,
} = {}) {
  const allMatches = getMatchIndex();
  const keyword = String(search).trim().toLowerCase();

  const filtered = keyword
    ? allMatches.filter((match) =>
        [
          ...match.teams,
          match.event,
          match.venue,
          match.date,
          match.matchType,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword)
      )
    : allMatches;

  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safeLimit = Math.min(
    50,
    Math.max(1, Math.floor(Number(limit) || 20))
  );

  const start = (safePage - 1) * safeLimit;

  return {
    total: filtered.length,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(filtered.length / safeLimit),
    matches: filtered.slice(start, start + safeLimit),
  };
}

// Wide and no-ball deliveries do not count as legal balls.
function isLegalDelivery(delivery) {
  const extras = delivery.extras || {};

  return (
    extras.wides === undefined &&
    extras.noballs === undefined
  );
}

function getDeliveryDetails(
  delivery,
  overNumber,
  ballNumber,
  deliveryLabel
) {
  const runs = delivery.runs || {};
  const extras = delivery.extras || {};

  const wickets = Array.isArray(delivery.wickets)
    ? delivery.wickets
    : [];

  const extraTypes = Object.entries(extras).map(
    ([type, value]) => `${type}: ${value}`
  );

  const wicketDetails = wickets.map((wicket) => ({
    playerOut: wicket.player_out || null,
    kind: wicket.kind || null,
    fielders: Array.isArray(wicket.fielders)
      ? wicket.fielders
          .map((fielder) => fielder.name)
          .filter(Boolean)
      : [],
  }));

  return {
    over: overNumber,
    ball: ballNumber,

    delivery: delivery.actual_delivery
      ? String(delivery.actual_delivery)
      : deliveryLabel,

    batter: delivery.batter || null,
    bowler: delivery.bowler || null,
    nonStriker: delivery.non_striker || null,

    batterRuns: toNumberOrNull(runs.batter),
    extraRuns: toNumberOrNull(runs.extras),
    totalRuns: toNumberOrNull(runs.total),

    extras: extraTypes,
    wickets: wicketDetails,
    isWicket: wicketDetails.length > 0,
  };
}

function buildInningsReplay(innings) {
  let totalRuns = 0;
  let runsAvailable = true;

  let totalWickets = 0;
  let legalBalls = 0;

  const deliveries = [];

  const overs = Array.isArray(innings.overs)
    ? innings.overs
    : [];

  for (const over of overs) {
    const overNumber = toNumberOrNull(over.over);

    const deliveriesInOver = Array.isArray(over.deliveries)
      ? over.deliveries
      : [];

    let legalBallsInOver = 0;

    for (const delivery of deliveriesInOver) {
      const legal = isLegalDelivery(delivery);

      // Illegal deliveries retain the next legal ball number.
      const ballNumber = legalBallsInOver + 1;

      const extras = delivery.extras || {};
      let suffix = "";

      if (extras.wides !== undefined && extras.noballs !== undefined) {
        suffix = "wd+nb";
      } else if (extras.wides !== undefined) {
        suffix = "wd";
      } else if (extras.noballs !== undefined) {
        suffix = "nb";
      }

      const baseLabel =
        overNumber !== null
          ? `${overNumber}.${ballNumber}`
          : `Ball ${deliveries.length + 1}`;

      const deliveryLabel = suffix
        ? `${baseLabel} ${suffix}`
        : baseLabel;

      const details = getDeliveryDetails(
        delivery,
        overNumber,
        ballNumber,
        deliveryLabel
      );

      // Do not silently treat missing run data as zero.
      if (details.totalRuns === null) {
        runsAvailable = false;
      } else if (runsAvailable) {
        totalRuns += details.totalRuns;
      }

      // Retired hurt is not counted as a wicket.
      totalWickets += details.wickets.filter(
        (wicket) => wicket.kind !== "retired hurt"
      ).length;

      if (legal) {
        legalBalls++;
        legalBallsInOver++;
      }

      deliveries.push({
        ...details,
        score: runsAvailable ? totalRuns : null,
        wicketsFallen: totalWickets,
        oversCompleted: Math.floor(legalBalls / 6),
        ballsInCurrentOver: legalBalls % 6,
      });
    }
  }

  return {
    team: innings.team || null,
    totalRuns: runsAvailable ? totalRuns : null,
    totalWickets,
    legalBalls,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    totalDeliveries: deliveries.length,
    deliveries,
  };
}

function getReplayByMatchId(matchId) {
  const match = readMatchFile(matchId);
  const info = match.info || {};

  const innings = (Array.isArray(match.innings) ? match.innings : [])
    .map((inning, index) => ({
      inningsNumber: index + 1,
      ...buildInningsReplay(inning),
    }));

  return {
    match: {
      id: String(matchId),
      teams: Array.isArray(info.teams) ? info.teams : [],
      date: info.dates?.[0] || null,
      matchType: info.match_type || null,
      season: info.season || null,
      event: getEventName(info.event),
      venue: info.venue || info.city || null,
      toss: info.toss || null,
      outcome: info.outcome || null,
      playerOfMatch: Array.isArray(info.player_of_match)
        ? info.player_of_match
        : [],
    },
    innings,
    source: "Cricsheet",
    license: "ODC-By",
  };
}

module.exports = {
  searchReplayMatches,
  getReplayByMatchId,
};
