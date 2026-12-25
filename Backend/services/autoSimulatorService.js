
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const { generateRandomBall } = require("./simulatorService");
const { emitMatchUpdate } = require("./socketService");
const { sendMatchNotification } = require("./notificationService");

const {
  evaluateOverPredictions,
  voidIncompleteOverPredictions,
} = require("./predictionService");

const simulations = new Map();
const BALL_INTERVAL = 3000;

const getMaxOvers = (matchType) => {
  const type = String(matchType || "T20").toUpperCase();

  if (type === "T20") return 20;
  if (type === "ODI") return 50;

  return Infinity;
};

const initializeInnings = (match) => {
  if (
    !Array.isArray(match.inningsScores) ||
    match.inningsScores.length < 2
  ) {
    match.inningsScores = [
      { runs: 0, wickets: 0, overs: 0, balls: 0, completed: false },
      { runs: 0, wickets: 0, overs: 0, balls: 0, completed: false },
    ];
  }

  return match.inningsScores;
};

const getCurrentInningsScore = (match) => {
  initializeInnings(match);
  return match.inningsScores[match.currentInnings - 1];
};

const syncCurrentScore = (match) => {
  const score = getCurrentInningsScore(match);

  match.score = {
    runs: score.runs,
    wickets: score.wickets,
    overs: score.overs,
    balls: score.balls,
  };
};

const calculateInningsScore = async (matchId, innings) => {
  const balls = await Ball.find({
    match: matchId,
    innings,
  })
    .sort({ sequenceNumber: 1 })
    .lean();

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ball of balls) {
    runs +=
      (Number(ball.runs) || 0) +
      (Number(ball.extras) || 0);

    if (ball.isWicket) {
      wickets += 1;
    }

    if (
      ball.extraType !== "WIDE" &&
      ball.extraType !== "NO_BALL"
    ) {
      legalBalls += 1;
    }
  }

  return {
    runs,
    wickets: Math.min(wickets, 10),
    overs: Math.floor(legalBalls / 6),
    balls: legalBalls % 6,
  };
};

const synchronizeInnings = async (match) => {
  initializeInnings(match);

  for (let innings = 1; innings <= 2; innings++) {
    const actualScore = await calculateInningsScore(
      match._id,
      innings
    );

    Object.assign(
      match.inningsScores[innings - 1],
      actualScore
    );
  }
};

const isInningsComplete = (score, maxOvers) => {
  return (
    score.wickets >= 10 ||
    (
      maxOvers !== Infinity &&
      score.overs >= maxOvers &&
      score.balls === 0
    )
  );
};

const getMatchResult = (match) => {
  const first = match.inningsScores[0];
  const second = match.inningsScores[1];

  const teamA = match.teamA;
  const teamB = match.teamB;

  if (second.runs > first.runs) {
    const wicketsRemaining = Math.max(
      0,
      10 - second.wickets
    );

    return {
      resultType: "TEAM_B_WIN",
      winner: "TEAM_B",
      marginRuns: 0,
      marginWickets: wicketsRemaining,
      summary: `${teamB?.name || "Team B"} won by ${wicketsRemaining} wickets.`,
      decidedAt: new Date(),
    };
  }

  if (first.runs > second.runs) {
    const runMargin = first.runs - second.runs;

    return {
      resultType: "TEAM_A_WIN",
      winner: "TEAM_A",
      marginRuns: runMargin,
      marginWickets: 0,
      summary: `${teamA?.name || "Team A"} won by ${runMargin} runs.`,
      decidedAt: new Date(),
    };
  }

  return {
    resultType: "TIE",
    winner: null,
    marginRuns: 0,
    marginWickets: 0,
    summary: "Match tied.",
    decidedAt: new Date(),
  };
};

const completeMatch = (match) => {
  match.inningsScores[1].completed = true;
  match.status = "COMPLETED";
  match.result = getMatchResult(match);
  match.completedAt = new Date();

  syncCurrentScore(match);
};

const broadcastMatchUpdate = (
  match,
  ball = null,
  inningsCompleted = false,
  predictionEvaluation = null
) => {
  const update = {
    matchId: match._id.toString(),
    ball: ball ? ball.toObject() : null,
    score: match.score,
    inningsScores: match.inningsScores,
    status: match.status,
    currentInnings: match.currentInnings,
    sequenceNumber: match.sequenceNumber,
    inningsCompleted,
    result: match.result,
    predictionEvaluation,
  };

  emitMatchUpdate(match._id.toString(), update);

  return update;
};

const evaluateCompletedOver = async (
  matchId,
  innings,
  overNumber
) => {
  try {
    return await evaluateOverPredictions(
      matchId,
      innings,
      overNumber
    );
  } catch (error) {
    console.error(
      "Automatic Prediction Evaluation Error:",
      error.message
    );

    return {
      success: false,
      evaluated: 0,
      message: "Prediction evaluation failed.",
    };
  }
};

const voidIncompleteOver = async (
  matchId,
  innings,
  overNumber
) => {
  try {
    return await voidIncompleteOverPredictions(
      matchId,
      innings,
      overNumber
    );
  } catch (error) {
    console.error(
      "Automatic Incomplete Over Void Error:",
      error.message
    );

    return {
      success: false,
      voided: 0,
      message: "Incomplete over prediction void failed.",
    };
  }
};

const finishCurrentInnings = async (match) => {
  const currentScore = getCurrentInningsScore(match);

  currentScore.completed = true;

  const completedInnings = match.currentInnings;

  if (match.currentInnings === 1) {
    match.currentInnings = 2;
    match.status = "LIVE";
  } else {
    completeMatch(match);
  }

  syncCurrentScore(match);
  await match.save();

  let predictionEvaluation = null;

  if (currentScore.balls > 0) {
    const incompleteOverNumber = currentScore.overs + 1;

    predictionEvaluation = await voidIncompleteOver(
      match._id,
      completedInnings,
      incompleteOverNumber
    );
  } else if (currentScore.overs > 0) {
    predictionEvaluation = await evaluateCompletedOver(
      match._id,
      completedInnings,
      currentScore.overs
    );
  }

  return broadcastMatchUpdate(
    match,
    null,
    true,
    predictionEvaluation
  );
};

const generateAndSaveBall = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match || match.status === "COMPLETED") {
    return null;
  }

  initializeInnings(match);

  const innings = match.currentInnings || 1;
  const inningsScore = getCurrentInningsScore(match);
  const maxOvers = getMaxOvers(match.matchType);

  if (isInningsComplete(inningsScore, maxOvers)) {
    return finishCurrentInnings(match);
  }

  if (
    innings === 2 &&
    inningsScore.runs > match.inningsScores[0].runs
  ) {
    return finishCurrentInnings(match);
  }

  const randomBall = generateRandomBall();

  const isWide = randomBall.extraType === "WIDE";
  const isNoBall = randomBall.extraType === "NO_BALL";
  const isLegalDelivery = !isWide && !isNoBall;

  const legalBallsBefore =
    inningsScore.overs * 6 + inningsScore.balls;

  const overNumber =
    Math.floor(legalBallsBefore / 6) + 1;

  const nextBallNumber =
    (legalBallsBefore % 6) + 1;

  const nextSequence = (match.sequenceNumber || 0) + 1;

  const ball = await Ball.create({
    match: match._id,
    innings,
    sequenceNumber: nextSequence,
    overNumber,
    ballNumber: nextBallNumber,
    ...randomBall,
  });

  inningsScore.runs +=
    (Number(randomBall.runs) || 0) +
    (Number(randomBall.extras) || 0);

  if (randomBall.isWicket) {
    inningsScore.wickets = Math.min(
      10,
      inningsScore.wickets + 1
    );
  }

  if (isLegalDelivery) {
    inningsScore.balls += 1;

    if (inningsScore.balls === 6) {
      inningsScore.balls = 0;
      inningsScore.overs += 1;
    }
  }

  match.sequenceNumber = nextSequence;

  const allOutOrOversComplete = isInningsComplete(
    inningsScore,
    maxOvers
  );

  const targetReached =
    innings === 2 &&
    inningsScore.runs > match.inningsScores[0].runs;

  const inningsCompleted =
    allOutOrOversComplete || targetReached;

  if (inningsCompleted) {
    inningsScore.completed = true;

    if (innings === 1) {
      match.currentInnings = 2;
    } else {
      completeMatch(match);
    }
  }

  if (match.status !== "COMPLETED") {
    match.status = "LIVE";
  }

  syncCurrentScore(match);
  await match.save();

  let predictionEvaluation = null;

  const overCompleted =
    isLegalDelivery &&
    inningsScore.balls === 0;

  if (overCompleted) {
    predictionEvaluation = await evaluateCompletedOver(
      match._id,
      innings,
      overNumber
    );
  } else if (inningsCompleted) {
    predictionEvaluation = await voidIncompleteOver(
      match._id,
      innings,
      overNumber
    );
  }

  const update = broadcastMatchUpdate(
    match,
    ball,
    inningsCompleted,
    predictionEvaluation
  );

  // Push notification runs independently of ball generation.
  sendMatchNotification(matchId, ball, match).catch(
    (error) => {
      console.error(
        "Match Notification Error:",
        error.message
      );
    }
  );

  return update;
};

const scheduleNextBall = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.status !== "RUNNING") {
    return;
  }

  simulation.timer = setTimeout(async () => {
    if (simulation.status !== "RUNNING") return;

    try {
      const result = await generateAndSaveBall(matchId);

      if (!result || result.status === "COMPLETED") {
        stopSimulation(matchId);
        return;
      }
    } catch (error) {
      console.error(
        "Automatic Ball Error:",
        error.message
      );

      simulation.status = "PAUSED";
      simulation.timer = null;
      return;
    }

    scheduleNextBall(matchId);
  }, BALL_INTERVAL);
};

const startSimulation = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found.");
  }

  const existing = simulations.get(matchId);

  if (existing?.status === "RUNNING") {
    throw new Error("Simulation is already running.");
  }

  if (existing?.status === "PAUSED") {
    throw new Error(
      "Simulation is paused. Use resume instead."
    );
  }

  if (match.status === "COMPLETED") {
    throw new Error("Match is already completed.");
  }

  await synchronizeInnings(match);

  const maxOvers = getMaxOvers(match.matchType);
  const firstInnings = match.inningsScores[0];
  const secondInnings = match.inningsScores[1];

  const secondInningsBalls = await Ball.countDocuments({
    match: match._id,
    innings: 2,
  });

  const firstInningsCompleted =
    firstInnings.completed ||
    isInningsComplete(firstInnings, maxOvers);

  if (firstInningsCompleted && secondInningsBalls === 0) {
    firstInnings.completed = true;
    secondInnings.completed = false;
    match.currentInnings = 2;
    match.status = "LIVE";
  } else if (secondInningsBalls > 0) {
    firstInnings.completed = true;
    match.currentInnings = 2;

    const targetReached =
      secondInnings.runs > firstInnings.runs;

    const secondCompleted =
      secondInnings.completed ||
      isInningsComplete(secondInnings, maxOvers) ||
      targetReached;

    if (secondCompleted) {
      secondInnings.completed = true;
      completeMatch(match);
      syncCurrentScore(match);
      await match.save();
      broadcastMatchUpdate(match, null, true);

      throw new Error("Match is already completed.");
    }

    secondInnings.completed = false;
    match.status = "LIVE";
  } else {
    match.currentInnings = 1;
    firstInnings.completed = false;
    match.status = "LIVE";
  }

  syncCurrentScore(match);
  await match.save();

  simulations.set(matchId, {
    status: "RUNNING",
    timer: null,
  });

  broadcastMatchUpdate(match);
  scheduleNextBall(matchId);

  return {
    matchId,
    status: "RUNNING",
    currentInnings: match.currentInnings,
    score: match.score,
    inningsScores: match.inningsScores,
    result: match.result,
    interval: BALL_INTERVAL,
  };
};

const pauseSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.status !== "RUNNING") {
    throw new Error("Simulation is not running.");
  }

  clearTimeout(simulation.timer);
  simulation.timer = null;
  simulation.status = "PAUSED";

  return {
    matchId,
    status: "PAUSED",
  };
};

const resumeSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.status !== "PAUSED") {
    throw new Error("Simulation is not paused.");
  }

  simulation.status = "RUNNING";
  scheduleNextBall(matchId);

  return {
    matchId,
    status: "RUNNING",
    interval: BALL_INTERVAL,
  };
};

const stopSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (simulation) {
    clearTimeout(simulation.timer);
    simulations.delete(matchId);
  }

  return {
    matchId,
    status: "STOPPED",
  };
};

const getSimulationStatus = (matchId) => {
  const simulation = simulations.get(matchId);

  return {
    matchId,
    status: simulation?.status || "STOPPED",
    interval: BALL_INTERVAL,
  };
};

module.exports = {
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  getSimulationStatus,
};
