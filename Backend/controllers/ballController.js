
const Ball = require("../models/Ball");
const Match = require("../models/Match");

const {
  emitMatchUpdate,
} = require("../services/socketService");

const {
  sendMatchNotification,
} = require("../services/notificationService");

const {
  evaluateOverPredictions,
} = require("../services/predictionService");

// Maximum overs based on match type
const getMaxOvers = (matchType) => {
  if (matchType === "T20") return 20;
  if (matchType === "ODI") return 50;

  return Infinity;
};

// Calculate final match result
const getMatchResult = (match) => {
  const firstInnings = match.inningsScores[0];
  const secondInnings = match.inningsScores[1];

  const teamA = match.teams.teamA;
  const teamB = match.teams.teamB;

  if (secondInnings.runs > firstInnings.runs) {
    const wicketsRemaining = Math.max(
      0,
      10 - secondInnings.wickets
    );

    return {
      resultType: "TEAM_B_WIN",
      winner: "TEAM_B",
      marginRuns: 0,
      marginWickets: wicketsRemaining,
      summary: `${teamB.name} won by ${wicketsRemaining} wickets.`,
      decidedAt: new Date(),
    };
  }

  if (firstInnings.runs > secondInnings.runs) {
    const runDifference =
      firstInnings.runs - secondInnings.runs;

    return {
      resultType: "TEAM_A_WIN",
      winner: "TEAM_A",
      marginRuns: runDifference,
      marginWickets: 0,
      summary: `${teamA.name} won by ${runDifference} runs.`,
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

// Copy current innings score to match.score
const syncCurrentScore = (match) => {
  const inningsIndex = match.currentInnings - 1;
  const innings = match.inningsScores[inningsIndex];

  match.score = {
    runs: innings.runs,
    wickets: innings.wickets,
    overs: innings.overs,
    balls: innings.balls,
  };
};

// Complete current innings
const completeCurrentInnings = (innings) => {
  innings.completed = true;
};

// Complete entire match
const completeMatch = (match) => {
  match.status = "COMPLETED";

  match.result = getMatchResult(match);
  match.completedAt = new Date();

  completeCurrentInnings(
    match.inningsScores[match.currentInnings - 1]
  );
};

// Add Ball to Live Match
const addBall = async (req, res) => {
  try {
    const {
      batsman,
      bowler,
      runs = 0,
      extras = 0,
      extraType = "NONE",
      isWicket = false,
      wicketType = null,
      commentary = "",
    } = req.body;

    const { matchId } = req.params;

    // Validate batsman and bowler
    if (
      typeof batsman !== "string" ||
      !batsman.trim() ||
      typeof bowler !== "string" ||
      !bowler.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Batsman and bowler are required.",
      });
    }

    // Validate runs and extras
    if (
      !Number.isInteger(runs) ||
      !Number.isInteger(extras) ||
      runs < 0 ||
      extras < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Runs and extras must be non-negative integers.",
      });
    }

    const allowedExtras = [
      "NONE",
      "WIDE",
      "NO_BALL",
      "BYE",
      "LEG_BYE",
    ];

    if (!allowedExtras.includes(extraType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid extra type.",
      });
    }

    if (extraType === "NONE" && extras > 0) {
      return res.status(400).json({
        success: false,
        message: "Select an extra type for extra runs.",
      });
    }

    if (extraType !== "NONE" && extras === 0) {
      return res.status(400).json({
        success: false,
        message: "Extra runs must be greater than zero.",
      });
    }

    if (typeof isWicket !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isWicket must be true or false.",
      });
    }

    // Find match
    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    if (match.status === "COMPLETED") {
      return res.status(400).json({
        success: false,
        message: "This match is already completed.",
      });
    }

    if (![1, 2].includes(match.currentInnings)) {
      return res.status(400).json({
        success: false,
        message: "Invalid innings number.",
      });
    }

    // Ensure innings score records exist
    if (
      !match.inningsScores ||
      match.inningsScores.length < 2
    ) {
      return res.status(400).json({
        success: false,
        message: "Match innings scores are not initialized.",
      });
    }

    const inningsNumber = match.currentInnings;
    const inningsIndex = inningsNumber - 1;
    const innings = match.inningsScores[inningsIndex];

    if (innings.completed) {
      return res.status(400).json({
        success: false,
        message: "This innings is already completed.",
      });
    }

    if (innings.wickets >= 10) {
      return res.status(400).json({
        success: false,
        message: "All wickets have fallen in this innings.",
      });
    }

    // Validate maximum overs
    const maxOvers = getMaxOvers(match.matchType);

    if (innings.overs >= maxOvers) {
      return res.status(400).json({
        success: false,
        message: "Maximum overs completed for this innings.",
      });
    }

    // Wide and no-ball are not legal deliveries
    const isLegalDelivery = ![
      "WIDE",
      "NO_BALL",
    ].includes(extraType);

    const legalBallsBefore =
      innings.overs * 6 + innings.balls;

    const legalBallsAfter = isLegalDelivery
      ? legalBallsBefore + 1
      : legalBallsBefore;

    const nextOverNumber =
      Math.floor(legalBallsBefore / 6) + 1;

    const nextBallNumber =
      (legalBallsBefore % 6) + 1;

    // Save ball record
    const ball = await Ball.create({
      match: match._id,
      innings: inningsNumber,
      sequenceNumber: (match.sequenceNumber || 0) + 1,
      overNumber: nextOverNumber,
      ballNumber: nextBallNumber,
      batsman: batsman.trim(),
      bowler: bowler.trim(),
      runs,
      extras,
      extraType,
      isWicket,
      wicketType: isWicket ? wicketType : null,
      commentary:
        typeof commentary === "string"
          ? commentary
          : "",
    });

    // Update innings score
    innings.runs += runs + extras;

    if (isWicket) {
      innings.wickets += 1;
    }

    innings.overs = Math.floor(legalBallsAfter / 6);
    innings.balls = legalBallsAfter % 6;

    match.sequenceNumber = ball.sequenceNumber;

    let inningsCompleted = false;

    // Check whether second innings has reached target
    const firstInnings = match.inningsScores[0];

    const targetReached =
      inningsNumber === 2 &&
      innings.runs > firstInnings.runs;

    // Check whether innings is completed
    const allOut = innings.wickets >= 10;

    const oversCompleted =
      innings.overs >= maxOvers;

    if (targetReached || allOut || oversCompleted) {
      completeCurrentInnings(innings);
      inningsCompleted = true;

      if (inningsNumber === 1) {
        // First innings completed: start second innings
        match.currentInnings = 2;
        match.status = "LIVE";

        syncCurrentScore(match);
      } else {
        // Second innings completed: finalize match
        completeMatch(match);

        syncCurrentScore(match);
      }
    } else {
      match.status = "LIVE";

      syncCurrentScore(match);
    }

    // Save match score before evaluating predictions
    await match.save();

    // Evaluate predictions when an over is completed.
    // Also evaluate the final partial over if innings ends early.
    let predictionEvaluation = {
      success: true,
      evaluated: 0,
      message: "Over is not completed yet.",
    };

    const overCompleted =
      isLegalDelivery && legalBallsAfter % 6 === 0;

    if (overCompleted || inningsCompleted) {
      try {
        predictionEvaluation =
          await evaluateOverPredictions(
            match._id,
            inningsNumber,
            nextOverNumber
          );
      } catch (predictionError) {
        console.error(
          "Prediction Evaluation Failed:",
          predictionError.message
        );

        predictionEvaluation = {
          success: false,
          evaluated: 0,
          message: "Prediction evaluation failed.",
        };
      }
    }

    // Prepare live update
    const liveUpdate = {
      matchId: match._id.toString(),
      ball: ball.toObject(),
      score: match.score,
      inningsScores: match.inningsScores,
      currentInnings: match.currentInnings,
      status: match.status,
      sequenceNumber: match.sequenceNumber,
      inningsCompleted,
      result: match.result,
      predictionEvaluation,
    };

    // Broadcast live score
    emitMatchUpdate(matchId, liveUpdate);

    // Send notification without blocking response
    Promise.resolve(
      sendMatchNotification(matchId, ball, match)
    ).catch((notificationError) => {
      console.error(
        "Match Notification Error:",
        notificationError.message
      );
    });

    return res.status(201).json({
      success: true,
      message:
        match.status === "COMPLETED"
          ? "Ball recorded. Match completed!"
          : inningsCompleted
            ? "Innings completed. Score updated!"
            : "Ball recorded and live score updated!",
      ball,
      score: match.score,
      inningsScores: match.inningsScores,
      currentInnings: match.currentInnings,
      status: match.status,
      sequenceNumber: match.sequenceNumber,
      inningsCompleted,
      result: match.result,
      predictionEvaluation,
    });
  } catch (error) {
    console.error("Add Ball Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to record ball.",
    });
  }
};

// Get Ball-by-Ball Commentary
const getMatchBalls = async (req, res) => {
  try {
    const { matchId } = req.params;

    const balls = await Ball.find({
      match: matchId,
    }).sort({
      sequenceNumber: 1,
    });

    return res.status(200).json({
      success: true,
      count: balls.length,
      balls,
    });
  } catch (error) {
    console.error("Get Balls Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch ball commentary.",
    });
  }
};

module.exports = {
  addBall,
  getMatchBalls,
};
