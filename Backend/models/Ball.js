
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Match",
      required: true,
    },

    innings: {
      type: Number,
      required: true,
      min: 1,
      max: 2,
    },

    sequenceNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    overNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    ballNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },

    batsman: {
      type: String,
      required: true,
      trim: true,
    },

    bowler: {
      type: String,
      required: true,
      trim: true,
    },

    runs: {
      type: Number,
      default: 0,
      min: 0,
    },

    extras: {
      type: Number,
      default: 0,
      min: 0,
    },

    extraType: {
      type: String,
      enum: ["NONE", "WIDE", "NO_BALL", "BYE", "LEG_BYE"],
      default: "NONE",
    },

    isWicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
      default: null,
    },

    commentary: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate ball sequence within an innings.
ballSchema.index(
  { match: 1, innings: 1, sequenceNumber: 1 },
  { unique: true }
);

// Optimize Socket.IO missed-ball recovery.
ballSchema.index({ match: 1, sequenceNumber: 1 });

const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball;
