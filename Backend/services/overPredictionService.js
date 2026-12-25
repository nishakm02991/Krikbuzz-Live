
const Ball = require("../models/Ball");
const Match = require("../models/Match");

// Predict Next Over Runs
const predictNextOver = async (matchId, innings = 1) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found.");
  }

  if (![1, 2].includes(Number(innings))) {
    throw new Error("Invalid innings number.");
  }

  const inningsNumber = Number(innings);
  const inningsScore = match.inningsScores?.[inningsNumber - 1];

  if (!inningsScore) {
    throw new Error("Innings score unavailable.");
  }

  if (inningsScore.completed) {
    throw new Error("This innings has already been completed.");
  }

  const balls = await Ball.find({
    match: matchId,
    innings: inningsNumber,
  }).sort({ sequenceNumber: 1 });

  const legalBalls = balls.filter(
    (ball) => !["WIDE", "NO_BALL"].includes(ball.extraType)
  ).length;

  const totalRuns = balls.reduce(
    (total, ball) =>
      total + (Number(ball.runs) || 0) + (Number(ball.extras) || 0),
    0
  );

  const totalWickets = balls.filter(
    (ball) => ball.isWicket
  ).length;

  const currentRunRate =
    legalBalls > 0
      ? (totalRuns / legalBalls) * 6
      : 6;

  // Estimate runs in next over
  let predictedRuns = Math.round(currentRunRate);

  // Adjust prediction based on wickets
  if (totalWickets >= 7) {
    predictedRuns = Math.max(2, predictedRuns - 2);
  } else if (totalWickets >= 4) {
    predictedRuns = Math.max(3, predictedRuns - 1);
  }

  predictedRuns = Math.max(
    0,
    Math.min(36, predictedRuns)
  );

  // Confidence based on available legal deliveries
  const confidence =
    legalBalls >= 30
      ? "HIGH"
      : legalBalls >= 12
        ? "MEDIUM"
        : "LOW";

  return {
    matchId,
    innings: inningsNumber,
    currentScore: `${totalRuns}/${totalWickets}`,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    currentRunRate: Number(currentRunRate.toFixed(2)),
    predictedNextOverRuns: predictedRuns,
    confidence,
    note: "Statistical estimate based on actual innings performance. Not a guaranteed result.",
  };
};

module.exports = {
  predictNextOver,
};
