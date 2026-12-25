
const Ball = require("../models/Ball");
const Match = require("../models/Match");

// Generate Match Statistics
const generateMatchStats = async (matchId, innings = 1) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found.");
  }

  const balls = await Ball.find({
    match: matchId,
    innings,
  }).sort({ sequenceNumber: 1 });

  let totalRuns = 0;
  let totalWickets = 0;
  let totalFours = 0;
  let totalSixes = 0;
  let totalExtras = 0;
  let legalBalls = 0;
  let dotBalls = 0;

  const extrasBreakdown = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
  };

  for (const ball of balls) {
    totalRuns += ball.runs + ball.extras;

    if (ball.isWicket) {
      totalWickets += 1;
    }

    if (ball.runs === 4) totalFours += 1;
    if (ball.runs === 6) totalSixes += 1;

    if (!["WIDE", "NO_BALL"].includes(ball.extraType)) {
      legalBalls += 1;
    }

    if (ball.runs === 0 && ball.extras === 0) {
      dotBalls += 1;
    }

    totalExtras += ball.extras;

    if (ball.extraType === "WIDE") {
      extrasBreakdown.wides += ball.extras;
    }

    if (ball.extraType === "NO_BALL") {
      extrasBreakdown.noBalls += ball.extras;
    }

    if (ball.extraType === "BYE") {
      extrasBreakdown.byes += ball.extras;
    }

    if (ball.extraType === "LEG_BYE") {
      extrasBreakdown.legByes += ball.extras;
    }
  }

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const runRate =
    legalBalls > 0
      ? Number(((totalRuns * 6) / legalBalls).toFixed(2))
      : 0;

  return {
    innings,
    score: `${totalRuns}/${totalWickets}`,
    totalRuns,
    totalWickets,
    totalFours,
    totalSixes,
    totalExtras,
    extrasBreakdown,
    legalBalls,
    overs,
    dotBalls,
    runRate,
  };
};

module.exports = {
  generateMatchStats,
};
