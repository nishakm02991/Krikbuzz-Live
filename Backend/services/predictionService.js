
const Prediction = require("../models/Prediction");
const Ball = require("../models/Ball");

// Evaluate predictions for a completed over
const evaluateOverPredictions = async (
  matchId,
  innings,
  overNumber
) => {
  try {
    const predictions = await Prediction.find({
      match: matchId,
      innings,
      overNumber,
      isEvaluated: false,
      isVoided: { $ne: true },
    });

    if (predictions.length === 0) {
      return {
        success: true,
        evaluated: 0,
        actualRuns: 0,
        message: "No pending predictions found.",
      };
    }

    const balls = await Ball.find({
      match: matchId,
      innings,
      overNumber,
    }).sort({ sequenceNumber: 1 });

    if (balls.length === 0) {
      return {
        success: true,
        evaluated: 0,
        actualRuns: 0,
        message: "No ball records found for this over.",
      };
    }

    // Wides and no-balls do not count as legal deliveries.
    const legalBalls = balls.filter(
      (ball) =>
        ball.extraType !== "WIDE" &&
        ball.extraType !== "NO_BALL"
    );

    if (legalBalls.length < 6) {
      return {
        success: true,
        evaluated: 0,
        actualRuns: 0,
        message: "Over is not complete yet.",
      };
    }

    // Total over runs include batsman runs and extras.
    const actualRuns = balls.reduce(
      (total, ball) =>
        total +
        (Number(ball.runs) || 0) +
        (Number(ball.extras) || 0),
      0
    );

    const operations = predictions.map((prediction) => {
      const difference = Math.abs(
        Number(prediction.predictedRuns) - actualRuns
      );

      let points = 0;

      if (difference === 0) {
        points = 10;
      } else if (difference <= 2) {
        points = 3;
      }

      return {
        updateOne: {
          filter: {
            _id: prediction._id,
            isEvaluated: false,
            isVoided: { $ne: true },
          },
          update: {
            $set: {
              points,
              isEvaluated: true,
            },
          },
        },
      };
    });

    const result = await Prediction.bulkWrite(operations);

    return {
      success: true,
      evaluated: result.modifiedCount,
      actualRuns,
      message: "Over predictions evaluated successfully.",
    };
  } catch (error) {
    console.error("Prediction Evaluation Error:", error);

    return {
      success: false,
      evaluated: 0,
      message: error.message,
    };
  }
};

// Void predictions for an incomplete over
const voidIncompleteOverPredictions = async (
  matchId,
  innings,
  overNumber
) => {
  try {
    const result = await Prediction.updateMany(
      {
        match: matchId,
        innings,
        overNumber,
        isEvaluated: false,
        isVoided: { $ne: true },
      },
      {
        $set: {
          points: 0,
          isEvaluated: true,
          isVoided: true,
        },
      }
    );

    return {
      success: true,
      voided: result.modifiedCount,
      message: "Incomplete over predictions voided successfully.",
    };
  } catch (error) {
    console.error("Void Prediction Error:", error);

    return {
      success: false,
      voided: 0,
      message: error.message,
    };
  }
};

module.exports = {
  evaluateOverPredictions,
  voidIncompleteOverPredictions,
};
