
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const { generateRandomBall } = require("./simulatorService");
const { emitMatchUpdate } = require("./socketService");
const { sendMatchNotification } = require("./notificationService");

const simulations = new Map();
const BALL_INTERVAL = 3000;

const getMaxOvers = (matchType) => {
  const type = String(matchType || "T20").toUpperCase();

  if (type === "T20") return 20;
  if (type === "ODI") return 50;

  return Infinity;
};

// Initialize both innings safely.
const initializeInnings = (match) => {
  if (!match.inningsScores || match.inningsScores.length < 2) {
    const oldScore = match.score || {};

    match.inningsScores = [
      {
        runs: oldScore.runs || 0,
        wickets: oldScore.wickets || 0,
        overs: oldScore.overs || 0,
        balls: oldScore.balls || 0,
        completed: false,
      },
      {
        runs: 0,
        wickets: 0,
        overs: 0,
        balls: 0,
        completed: false,
      },
    ];
  }

  return match.inningsScores;
};

const getInningsScore = (match) => {
  initializeInnings(match);
  return match.inningsScores[match.currentInnings - 1];
};

// Keep the main score synchronized with the current innings.
const syncCurrentScore = (match) => {
  const inningsScore = getInningsScore(match);

  match.score = {
    runs: inningsScore.runs,
    wickets: inningsScore.wickets,
    overs: inningsScore.overs,
    balls: inningsScore.balls,
  };
};

// Finish current innings.
const finishInnings = async (match) => {
  const inningsScore = getInningsScore(match);
  inningsScore.completed = true;

  if (match.currentInnings === 1) {
    match.currentInnings = 2;
    syncCurrentScore(match);
    match.status = "LIVE";
  } else {
    match.status = "COMPLETED";
    syncCurrentScore(match);
  }

  await match.save();

  const update = {
    matchId: match._id.toString(),
    score: match.score,
    inningsScores: match.inningsScores,
    status: match.status,
    currentInnings: match.currentInnings,
    sequenceNumber: match.sequenceNumber,
    inningsCompleted: true,
  };

  emitMatchUpdate(match._id.toString(), update);

  return update;
};

// Generate and save one ball.
const generateAndSaveBall = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match || match.status === "COMPLETED") {
    return null;
  }

  initializeInnings(match);

  const innings = match.currentInnings;
  const inningsScore = getInningsScore(match);
  const maxOvers = getMaxOvers(match.matchType);

  // Check whether the current innings has already finished.
  const inningsAlreadyComplete =
    inningsScore.completed ||
    inningsScore.wickets >= 10 ||
    (maxOvers !== Infinity &&
      inningsScore.overs >= maxOvers &&
      inningsScore.balls === 0);

  if (inningsAlreadyComplete) {
    return finishInnings(match);
  }

  // Check target before generating another ball.
  if (
    innings === 2 &&
    inningsScore.runs >= match.inningsScores[0].runs + 1
  ) {
    return finishInnings(match);
  }

  const randomBall = generateRandomBall();

  const isWide = randomBall.extraType === "WIDE";
  const isNoBall = randomBall.extraType === "NO_BALL";
  const isLegalDelivery = !isWide && !isNoBall;

  // Calculate over and ball number BEFORE updating the score.
  const overNumber = inningsScore.overs + 1;
  const ballNumber = isLegalDelivery
    ? inningsScore.balls + 1 || 1
    : inningsScore.balls + 1 || 1;

  const ball = await Ball.create({
    match: match._id,
    innings,
    sequenceNumber: (match.sequenceNumber || 0) + 1,
    overNumber,
    ballNumber,
    ...randomBall,
  });

  // Update innings score.
  inningsScore.runs +=
    (randomBall.runs || 0) + (randomBall.extras || 0);

  if (randomBall.isWicket) {
    inningsScore.wickets = Math.min(10, inningsScore.wickets + 1);
  }

  if (isLegalDelivery) {
    inningsScore.balls += 1;

    if (inningsScore.balls === 6) {
      inningsScore.balls = 0;
      inningsScore.overs += 1;
    }
  }

  match.sequenceNumber = (match.sequenceNumber || 0) + 1;

  syncCurrentScore(match);

  const targetReached =
    innings === 2 &&
    inningsScore.runs >= match.inningsScores[0].runs + 1;

  const inningsCompleted =
    inningsScore.wickets >= 10 ||
    (maxOvers !== Infinity &&
      inningsScore.overs >= maxOvers &&
      inningsScore.balls === 0) ||
    targetReached;

  if (inningsCompleted) {
    inningsScore.completed = true;

    if (innings === 1) {
      // Start second innings.
      match.currentInnings = 2;
      syncCurrentScore(match);
      match.status = "LIVE";
    } else {
      match.status = "COMPLETED";
    }
  } else {
    match.status = "LIVE";
  }

  await match.save();

  const liveUpdate = {
    matchId: match._id.toString(),
    ball: ball.toObject(),
    score: match.score,
    inningsScores: match.inningsScores,
    status: match.status,
    currentInnings: match.currentInnings,
    sequenceNumber: match.sequenceNumber,
    inningsCompleted,
  };

  emitMatchUpdate(matchId, liveUpdate);

  try {
    await sendMatchNotification(matchId, ball, match);
  } catch (error) {
    console.error("Match Notification Error:", error.message);
  }

  return liveUpdate;
};

// Schedule next ball after 3 seconds.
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
      console.error("Automatic Ball Error:", error.message);
      simulation.status = "PAUSED";
      simulation.timer = null;
      return;
    }

    scheduleNextBall(matchId);
  }, BALL_INTERVAL);
};

// Start simulation.
const startSimulation = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match) {
    throw new Error("Match not found.");
  }

  if (match.status === "COMPLETED") {
    throw new Error("Completed match cannot be started.");
  }

  const existing = simulations.get(matchId);

  if (existing?.status === "RUNNING") {
    throw new Error("Simulation is already running.");
  }

  if (existing?.status === "PAUSED") {
    throw new Error("Simulation is paused. Use resume instead.");
  }

  simulations.set(matchId, {
    status: "RUNNING",
    timer: null,
  });

  scheduleNextBall(matchId);

  return {
    matchId,
    status: "RUNNING",
    interval: BALL_INTERVAL,
  };
};

// Pause simulation.
const pauseSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.status !== "RUNNING") {
    throw new Error("Simulation is not running.");
  }

  clearTimeout(simulation.timer);
  simulation.timer = null;
  simulation.status = "PAUSED";

  return { matchId, status: "PAUSED" };
};

// Resume simulation.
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

// Stop simulation.
const stopSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (simulation) {
    clearTimeout(simulation.timer);
    simulations.delete(matchId);
  }

  return { matchId, status: "STOPPED" };
};

// Get simulation status.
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
