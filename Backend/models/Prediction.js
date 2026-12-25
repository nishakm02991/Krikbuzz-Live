
const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },

    overNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    predictedRuns: {
      type: Number,
      required: true,
      min: 0,
      max: 36,
    },

    points: {
      type: Number,
      default: 0,
      min: 0,
    },

    isEvaluated: {
      type: Boolean,
      default: false,
    },

    // True when an innings ends before the over is completed.
    isVoided: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

predictionSchema.index(
  {
    match: 1,
    user: 1,
    innings: 1,
    overNumber: 1,
  },
  {
    unique: true,
  }
);

module.exports = mongoose.model(
  "Prediction",
  predictionSchema
);
