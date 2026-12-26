
const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const {
  getMatchesByDate,
  getMatchState: getBigBallsMatchState,
  getMatchScorecard: getBigBallsMatchScorecard,
} = require("./bigBallsCricketService");

const {
  getMatchState: getSportScoreMatchState,
  getMatchScorecard: getSportScoreMatchScorecard,
} = require("./sportScoreCricketService");

const getMaxOvers = (matchType) => {
  const type = String(matchType || "").toUpperCase();

  if (type.includes("T20")) return 20;
  if (type.includes("ODI")) return 50;

  return null;
};

// ========================================
// LOCAL MONGODB MATCH CONTEXT
// ========================================

const calculateInningsScore = (balls, completed = false) => {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ball of balls) {
    runs +=
      (Number(ball.runs) || 0) +
      (Number(ball.extras) || 0);

    if (ball.isWicket) wickets += 1;

    if (
      ball.extraType !== "WIDE" &&
      ball.extraType !== "NO_BALL"
    ) {
      legalBalls += 1;
    }
  }

  return {
    runs,
    wickets,
    overs: Math.floor(legalBalls / 6),
    balls: legalBalls % 6,
    completed,
    totalDeliveries: balls.length,
  };
};

const getLocalMatchAIContext = async (matchId) => {
  const match = await Match.findById(matchId).lean();

  if (!match) {
    throw new Error("Match not found.");
  }

  const allBalls = await Ball.find({
    match: matchId,
  })
    .sort({ sequenceNumber: 1 })
    .lean();

  const firstInningsBalls = allBalls.filter(
    (ball) => ball.innings === 1
  );

  const secondInningsBalls = allBalls.filter(
    (ball) => ball.innings === 2
  );

  const firstInnings = calculateInningsScore(
    firstInningsBalls,
    match.inningsScores?.[0]?.completed || false
  );

  const secondInnings = calculateInningsScore(
    secondInningsBalls,
    match.inningsScores?.[1]?.completed || false
  );

  const currentInnings = match.currentInnings || 1;

  const currentInningsBalls =
    currentInnings === 2
      ? secondInningsBalls
      : firstInningsBalls;

  const currentScore =
    currentInnings === 2
      ? secondInnings
      : firstInnings;

  const recentBalls = currentInningsBalls
    .slice(-12)
    .map((ball) => ({
      sequenceNumber: ball.sequenceNumber,
      overNumber: ball.overNumber,
      ballNumber: ball.ballNumber,
      batsman: ball.batsman,
      bowler: ball.bowler,
      runs: ball.runs,
      extras: ball.extras,
      extraType: ball.extraType,
      isWicket: ball.isWicket,
      wicketType: ball.wicketType,
      commentary: ball.commentary,
    }));

  const legalBalls =
    currentScore.overs * 6 + currentScore.balls;

  const maxOvers = getMaxOvers(match.matchType);

  const remainingBalls =
    match.status === "COMPLETED" || maxOvers === null
      ? null
      : Math.max(0, maxOvers * 6 - legalBalls);

  const runRate =
    legalBalls > 0
      ? Number(
          ((currentScore.runs * 6) / legalBalls).toFixed(2)
        )
      : 0;

  const isSecondInnings = currentInnings === 2;

  const target = isSecondInnings
    ? firstInnings.runs + 1
    : null;

  const runsRequired =
    isSecondInnings && match.status !== "COMPLETED"
      ? Math.max(0, target - currentScore.runs)
      : null;

  const requiredRunRate =
    runsRequired !== null &&
    remainingBalls !== null &&
    remainingBalls > 0
      ? Number(
          ((runsRequired * 6) / remainingBalls).toFixed(2)
        )
      : null;

  const teamA = match.teamA || match.teams?.teamA || null;
  const teamB = match.teamB || match.teams?.teamB || null;

  return {
    matchId: match._id.toString(),
    source: "LOCAL_MONGODB",

    teams: {
      teamA,
      teamB,
    },

    matchType: match.matchType,
    venue: match.venue,
    status: match.status,
    currentInnings,

    inningsScores: {
      firstInnings,
      secondInnings,
    },

    score: currentScore,
    runRate,
    target,
    runsRequired,
    remainingBalls,
    requiredRunRate,

    wicketsRemaining: Math.max(
      0,
      10 - currentScore.wickets
    ),

    sequenceNumber: match.sequenceNumber,
    recentBalls,

    dataLimitations: [
      "Batting team identity for each innings is not stored.",
      "Match winner is not independently verified.",
      "Player names may be demo simulator names.",
      "Test match remaining overs are not calculated.",
    ],
  };
};

// ========================================
// SPORTSCORE MATCH CONTEXT
// ========================================

const getSportScoreMatchAIContext = async (matchId) => {
  let stateData = null;
  let scorecardData = null;

  const limitations = [];

  try {
    stateData = await getSportScoreMatchState(matchId);
  } catch (error) {
    console.error(
      "SportScore match state unavailable:",
      error.message
    );

    limitations.push(
      "SportScore match state is currently unavailable."
    );
  }

  try {
    scorecardData =
      await getSportScoreMatchScorecard(matchId);
  } catch (error) {
    console.error(
      "SportScore scorecard unavailable:",
      error.message
    );

    limitations.push(
      "SportScore scorecard is currently unavailable."
    );
  }

  const match =
    stateData?.match ||
    scorecardData?.match ||
    null;

  if (!match) {
    throw new Error(
      "SportScore match details are currently unavailable. Please refresh and try again."
    );
  }

  const innings =
    scorecardData?.innings ||
    scorecardData?.scorecard?.innings ||
    [];

  const scorecardAvailable =
    scorecardData?.meta?.available === true ||
    innings.length > 0;

  if (!scorecardAvailable) {
    limitations.push(
      "Detailed innings statistics are not available from the provider yet."
    );
  }

  if (!stateData?.available) {
    limitations.push(
      "Live match state could not be verified."
    );
  }

  return {
    matchId: String(matchId),
    source: "SPORTSCORE_API",

    teams: {
      teamA: match.home || null,
      teamB: match.away || null,
    },

    matchType: match.format || null,
    competition:
      match.competition?.name ||
      match.league ||
      null,

    venue: match.venue || null,
    status: match.status || null,
    statusText: match.status_text || null,
    kickoff: match.kickoff_utc || null,

    liveState: stateData?.state || null,

    score: match.score || null,
    innings,
    scorecard: scorecardData?.scorecard || {
      innings,
    },

    dataLimitations: [
      "Match data is sourced from SportScore.",
      "Only statistics supplied by the provider are used.",
      ...limitations,
    ],
  };
};

// ========================================
// BIGBALLSDATA MATCH CONTEXT
// ========================================

const getBigBallsMatchAIContext = async (matchId) => {
  const date = new Date().toISOString().slice(0, 10);

  const matches = await getMatchesByDate(date, 200);

  const match = matches.find((item) => {
    const providerMatchId =
      item.id || item.match_id || item.matchId;

    return String(providerMatchId) === String(matchId);
  });

  if (!match) {
    console.error("BIGBALLSDATA MATCH LOOKUP FAILED:", {
      requestedMatchId: String(matchId),
      availableMatchIds: matches.slice(0, 10).map(
        (item) => item.id || item.match_id || item.matchId
      ),
    });

    throw new Error(
      "External match not found in the available BigBallsData match list."
    );
  }

  let stateData = null;
  let scorecardData = null;

  const limitations = [];

  try {
    stateData = await getBigBallsMatchState(matchId);
  } catch (error) {
    console.warn(
      "BigBallsData match state unavailable:",
      error.message
    );

    limitations.push(
      "Live match state is currently unavailable."
    );
  }

  try {
    scorecardData =
      await getBigBallsMatchScorecard(matchId);
  } catch (error) {
    console.warn(
      "BigBallsData scorecard unavailable:",
      error.message
    );

    limitations.push(
      "Detailed scorecard is currently unavailable."
    );
  }

  const scorecard =
    scorecardData?.data || scorecardData || null;

  const liveState = stateData?.state || null;

  if (!liveState && !scorecard) {
    throw new Error(
      "Verified BigBallsData match score information is currently unavailable."
    );
  }

  return {
    matchId: String(matchId),
    source: "BIGBALLSDATA",

    teams: {
      teamA: match.home || null,
      teamB: match.away || null,
    },

    matchType: match.format || null,
    competition: match.competition || null,
    venue: match.venue || null,
    status: match.status || null,
    kickoff: match.kickoff_utc || null,

    scorecard,
    liveState,

    dataLimitations: [
      "External provider data only.",
      "Unavailable statistics are not inferred.",
      ...limitations,
    ],
  };
};

// ========================================
// MAIN AI CONTEXT ROUTER
// ========================================

const getMatchAIContext = async (matchId) => {
  if (!matchId || typeof matchId !== "string") {
    throw new Error("Valid match ID is required.");
  }

  // Local MongoDB demo matches
  if (mongoose.Types.ObjectId.isValid(matchId)) {
    return getLocalMatchAIContext(matchId);
  }

  // SportScore matches
  if (matchId.startsWith("sportscore_")) {
    return getSportScoreMatchAIContext(matchId);
  }

  // Other external matches use BigBallsData
  return getBigBallsMatchAIContext(matchId);
};

module.exports = {
  getMatchAIContext,
};
