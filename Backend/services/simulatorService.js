
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const { emitMatchUpdate } = require("./socketService");
const { sendMatchNotification } = require("./notificationService");

const {
  evaluateOverPredictions,
  voidIncompleteOverPredictions,
} = require("./predictionService");

const BALL_INTERVAL = 3000;
const MAX_WICKETS = 10;

const MAX_OVERS = {
  T20: 20,
  ODI: 50,
};

const simulations = new Map();
const startingSimulations = new Set();
const inFlightSimulations = new Set();

// ========================================
// RANDOM BALL GENERATOR
// ========================================

const generateRandomBall = () => {
  const outcomes = [
    { runs: 0, extras: 0, extraType: "NONE", isWicket: false, weight: 20 },
    { runs: 1, extras: 0, extraType: "NONE", isWicket: false, weight: 30 },
    { runs: 2, extras: 0, extraType: "NONE", isWicket: false, weight: 12 },
    { runs: 3, extras: 0, extraType: "NONE", isWicket: false, weight: 3 },
    { runs: 4, extras: 0, extraType: "NONE", isWicket: false, weight: 15 },
    { runs: 6, extras: 0, extraType: "NONE", isWicket: false, weight: 8 },
    { runs: 0, extras: 1, extraType: "WIDE", isWicket: false, weight: 5 },
    { runs: 0, extras: 1, extraType: "NO_BALL", isWicket: false, weight: 3 },
    { runs: 0, extras: 0, extraType: "NONE", isWicket: true, weight: 4 },
  ];

  const totalWeight = outcomes.reduce(
    (total, outcome) => total + outcome.weight,
    0
  );

  let randomValue = Math.random() * totalWeight;

  const result =
    outcomes.find((outcome) => {
      randomValue -= outcome.weight;
      return randomValue < 0;
    }) || outcomes[0];

  const commentary = result.isWicket
    ? "OUT! The batsman is dismissed!"
    : result.extraType === "WIDE"
      ? "WIDE! One extra run."
      : result.extraType === "NO_BALL"
        ? "NO BALL! One extra run."
        : result.runs === 6
          ? "SIX! What a powerful hit!"
          : result.runs === 4
            ? "FOUR! Beautiful boundary!"
            : result.runs === 0
              ? "Dot ball! No run scored."
              : `${result.runs} run(s) scored.`;

  return {
    batsman: "Demo Batsman",
    bowler: "Demo Bowler",
    runs: result.runs,
    extras: result.extras,
    extraType: result.extraType,
    isWicket: result.isWicket,
    wicketType: result.isWicket ? "BOWLED" : null,
    commentary,
  };
};

// ========================================
// SCORE HELPERS
// ========================================

const isLegalDelivery = (ball) =>
  !["WIDE", "NO_BALL"].includes(ball.extraType);

const getOversAndBalls = (legalBalls) => ({
  overs: Math.floor(legalBalls / 6),
  balls: legalBalls % 6,
});

const getMaxOvers = (matchType) =>
  MAX_OVERS[matchType] || 20;

const createEmptyInnings = () => ({
  runs: 0,
  wickets: 0,
  overs: 0,
  balls: 0,
  completed: false,
});

const calculateInningsScore = async (matchId, innings) => {
  const balls = await Ball.find({
    match: matchId,
    innings,
  })
    .sort({ sequenceNumber: 1 })
    .lean();

  const score = balls.reduce(
    (total, ball) => {
      total.runs +=
        Number(ball.runs || 0) + Number(ball.extras || 0);

      if (ball.isWicket) {
        total.wickets += 1;
      }

      if (isLegalDelivery(ball)) {
        total.legalBalls += 1;
      }

      return total;
    },
    {
      runs: 0,
      wickets: 0,
      legalBalls: 0,
    }
  );

  return {
    runs: score.runs,
    wickets: score.wickets,
    ...getOversAndBalls(score.legalBalls),
    legalBalls: score.legalBalls,
  };
};

const updateInningsScore = (match, innings, score) => {
  match.inningsScores[innings - 1] = {
    runs: score.runs,
    wickets: score.wickets,
    overs: score.overs,
    balls: score.balls,
    completed:
      match.inningsScores[innings - 1]?.completed || false,
  };

  match.score = {
    runs: score.runs,
    wickets: score.wickets,
    overs: score.overs,
    balls: score.balls,
  };
};

// ========================================
// SYNCHRONIZE EXISTING MATCH DATA
// ========================================

const synchronizeInnings = async (match) => {
  if (!Array.isArray(match.inningsScores)) {
    match.inningsScores = [
      createEmptyInnings(),
      createEmptyInnings(),
    ];
  }

  while (match.inningsScores.length < 2) {
    match.inningsScores.push(createEmptyInnings());
  }

  for (let innings = 1; innings <= 2; innings += 1) {
    const calculated = await calculateInningsScore(
      match._id,
      innings
    );

    const existing = match.inningsScores[innings - 1];

    match.inningsScores[innings - 1] = {
      runs: calculated.runs,
      wickets: calculated.wickets,
      overs: calculated.overs,
      balls: calculated.balls,
      completed: existing.completed || false,
    };
  }

  const currentInnings = match.currentInnings || 1;
  const currentScore = match.inningsScores[currentInnings - 1];

  if (currentScore) {
    match.score = {
      runs: currentScore.runs,
      wickets: currentScore.wickets,
      overs: currentScore.overs,
      balls: currentScore.balls,
    };
  }

  const lastBall = await Ball.findOne({
    match: match._id,
  })
    .sort({ sequenceNumber: -1 })
    .select("sequenceNumber")
    .lean();

  match.sequenceNumber = Math.max(
    Number(match.sequenceNumber || 0),
    Number(lastBall?.sequenceNumber || 0)
  );

  await match.save();
};

// ========================================
// INNINGS COMPLETION
// ========================================

const finishInnings = async (match, inningsScore) => {
  const currentInnings = match.currentInnings;
  const firstInningsRuns = match.inningsScores[0].runs;

  const targetReached =
    currentInnings === 2 &&
    inningsScore.runs > firstInningsRuns;

  const allOut = inningsScore.wickets >= MAX_WICKETS;

  const oversCompleted =
    inningsScore.legalBalls >=
    getMaxOvers(match.matchType) * 6;

  if (!allOut && !oversCompleted && !targetReached) {
    return false;
  }

  await voidIncompleteOverPredictions(
    match._id,
    currentInnings
  );

  match.inningsScores[currentInnings - 1].completed = true;

  if (currentInnings === 1) {
    match.currentInnings = 2;

    match.inningsScores[1] = createEmptyInnings();

    match.score = {
      runs: 0,
      wickets: 0,
      overs: 0,
      balls: 0,
    };

    await match.save();

    return false;
  }

  match.status = "COMPLETED";
  match.completedAt = new Date();

  const secondInningsRuns = inningsScore.runs;

  if (secondInningsRuns > firstInningsRuns) {
    const wicketsRemaining =
      MAX_WICKETS - inningsScore.wickets;

    match.result = {
      resultType: "TEAM_B_WIN",
      winner: "TEAM_B",
      marginRuns: null,
      marginWickets: wicketsRemaining,
      summary: `${match.teamB.shortName} won by ${wicketsRemaining} wickets.`,
      decidedAt: new Date(),
    };
  } else if (firstInningsRuns > secondInningsRuns) {
    const runMargin =
      firstInningsRuns - secondInningsRuns;

    match.result = {
      resultType: "TEAM_A_WIN",
      winner: "TEAM_A",
      marginRuns: runMargin,
      marginWickets: null,
      summary: `${match.teamA.shortName} won by ${runMargin} runs.`,
      decidedAt: new Date(),
    };
  } else {
    match.result = {
      resultType: "TIE",
      winner: null,
      marginRuns: null,
      marginWickets: null,
      summary: "Match tied.",
      decidedAt: new Date(),
    };
  }

  await match.save();

  return true;
};

// ========================================
// GENERATE AND SAVE BALL
// ========================================

const generateAndSaveBall = async (matchId) => {
  const match = await Match.findById(matchId);

  if (!match || match.status !== "LIVE") {
    throw new Error("Match is not available for simulation.");
  }

  if (!MAX_OVERS[match.matchType]) {
    throw new Error(
      "Simulation supports T20 and ODI matches only."
    );
  }

  const innings = match.currentInnings || 1;

  const inningsScore = await calculateInningsScore(
    matchId,
    innings
  );

  const generated = generateRandomBall();
  const legal = isLegalDelivery(generated);

  const nextSequence =
    Number(match.sequenceNumber || 0) + 1;

  const overNumber =
    Math.floor(inningsScore.legalBalls / 6) + 1;

  const ballNumber =
    (inningsScore.legalBalls % 6) + 1;

  const ball = await Ball.create({
    match: matchId,
    innings,
    sequenceNumber: nextSequence,
    overNumber,
    ballNumber,
    batsman: generated.batsman,
    bowler: generated.bowler,
    runs: generated.runs,
    extras: generated.extras,
    extraType: generated.extraType,
    isWicket: generated.isWicket,
    wicketType: generated.wicketType,
    commentary: generated.commentary,
  });

  inningsScore.runs +=
    generated.runs + generated.extras;

  if (generated.isWicket) {
    inningsScore.wickets += 1;
  }

  if (legal) {
    inningsScore.legalBalls += 1;
  }

  const formattedScore = getOversAndBalls(
    inningsScore.legalBalls
  );

  inningsScore.overs = formattedScore.overs;
  inningsScore.balls = formattedScore.balls;

  match.sequenceNumber = nextSequence;

  updateInningsScore(match, innings, inningsScore);

  await match.save();

  if (
    legal &&
    inningsScore.legalBalls > 0 &&
    inningsScore.legalBalls % 6 === 0
  ) {
    await evaluateOverPredictions(
      matchId,
      innings,
      overNumber
    );
  }

  const matchCompleted = await finishInnings(
    match,
    inningsScore
  );

  const update = {
    matchId: matchId.toString(),
    ball,
    score: match.score,
    inningsScores: match.inningsScores,
    currentInnings: match.currentInnings,
    sequenceNumber: match.sequenceNumber,
    status: match.status,
    result: match.result,
  };

  emitMatchUpdate(matchId, update);

  Promise.resolve(
    sendMatchNotification(matchId, ball, match)
  ).catch((error) => {
    console.error(
      "Match Notification Error:",
      error.message
    );
  });

  return {
    ball,
    match,
    matchCompleted,
  };
};

// ========================================
// SIMULATION SCHEDULER
// ========================================

const scheduleNextBall = (matchId) => {
  const simulation = simulations.get(matchId);

  if (
    !simulation ||
    simulation.paused ||
    simulation.stopped ||
    simulation.timer ||
    inFlightSimulations.has(matchId)
  ) {
    return;
  }

  simulation.timer = setTimeout(async () => {
    simulation.timer = null;
    inFlightSimulations.add(matchId);

    try {
      const result = await generateAndSaveBall(matchId);

      const current = simulations.get(matchId);

      if (!current || current.stopped) {
        return;
      }

      if (result.matchCompleted) {
        simulations.delete(matchId);
        return;
      }
    } catch (error) {
      console.error("Simulation Error:", error.message);

      const current = simulations.get(matchId);

      if (current) {
        current.paused = true;
      }
    } finally {
      inFlightSimulations.delete(matchId);

      const current = simulations.get(matchId);

      if (current && !current.paused && !current.stopped) {
        scheduleNextBall(matchId);
      }
    }
  }, BALL_INTERVAL);
};

// ========================================
// START SIMULATION
// ========================================

const startSimulation = async (matchId) => {
  if (
    simulations.has(matchId) ||
    startingSimulations.has(matchId)
  ) {
    return {
      success: false,
      message: "Simulation is already running or starting.",
    };
  }

  startingSimulations.add(matchId);

  try {
    const match = await Match.findById(matchId);

    if (!match) {
      throw new Error("Match not found.");
    }

    if (match.status !== "LIVE") {
      throw new Error("Only live matches can be simulated.");
    }

    if (!MAX_OVERS[match.matchType]) {
      throw new Error(
        "Simulation supports T20 and ODI matches only."
      );
    }

    await synchronizeInnings(match);

    simulations.set(matchId, {
      paused: false,
      stopped: false,
      timer: null,
    });

    scheduleNextBall(matchId);

    return {
      success: true,
      message:
        "Simulation started. A ball will be generated every 3 seconds.",
    };
  } finally {
    startingSimulations.delete(matchId);
  }
};

// ========================================
// PAUSE SIMULATION
// ========================================

const pauseSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.stopped) {
    return {
      success: false,
      message: "No active simulation found.",
    };
  }

  clearTimeout(simulation.timer);

  simulation.timer = null;
  simulation.paused = true;

  return {
    success: true,
    message: "Simulation paused.",
  };
};

// ========================================
// RESUME SIMULATION
// ========================================

const resumeSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation || simulation.stopped) {
    return {
      success: false,
      message: "No paused simulation found.",
    };
  }

  if (!simulation.paused) {
    return {
      success: false,
      message: "Simulation is already running.",
    };
  }

  simulation.paused = false;
  scheduleNextBall(matchId);

  return {
    success: true,
    message: "Simulation resumed.",
  };
};

// ========================================
// STOP SIMULATION
// ========================================

const stopSimulation = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation) {
    return {
      success: false,
      message: "No active simulation found.",
    };
  }

  clearTimeout(simulation.timer);

  simulation.stopped = true;
  simulations.delete(matchId);

  return {
    success: true,
    message: "Simulation stopped.",
  };
};

// ========================================
// SIMULATION STATUS
// ========================================

const getSimulationStatus = (matchId) => {
  const simulation = simulations.get(matchId);

  if (!simulation) {
    return {
      running: false,
      paused: false,
      stopped: true,
    };
  }

  return {
    running: !simulation.paused,
    paused: simulation.paused,
    stopped: simulation.stopped,
  };
};

module.exports = {
  startSimulation,
  pauseSimulation,
  resumeSimulation,
  stopSimulation,
  getSimulationStatus,
  generateAndSaveBall,
  generateRandomBall,
};
