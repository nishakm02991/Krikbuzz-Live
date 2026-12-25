
const mongoose = require("mongoose");

const inningsScoreSchema = new mongoose.Schema(
  {
    runs: { type: Number, default: 0, min: 0 },
    wickets: { type: Number, default: 0, min: 0, max: 10 },
    overs: { type: Number, default: 0, min: 0 },
    balls: { type: Number, default: 0, min: 0, max: 5 },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const matchResultSchema = new mongoose.Schema(
  {
    resultType: {
      type: String,
      enum: ["TEAM_A_WIN", "TEAM_B_WIN", "TIE", "NO_RESULT"],
      default: null,
    },
    winner: {
      type: String,
      enum: ["TEAM_A", "TEAM_B", null],
      default: null,
    },
    marginRuns: { type: Number, default: null, min: 0 },
    marginWickets: { type: Number, default: null, min: 0, max: 10 },
    summary: { type: String, default: "", trim: true },
    decidedAt: { type: Date, default: null },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    teamA: {
      name: { type: String, required: true, trim: true },
      shortName: { type: String, required: true, trim: true },
    },
    teamB: {
      name: { type: String, required: true, trim: true },
      shortName: { type: String, required: true, trim: true },
    },
    matchType: {
      type: String,
      enum: ["T20", "ODI", "TEST"],
      default: "T20",
    },
    venue: { type: String, required: true, trim: true },

    // Venue location details
    city: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true },
    venueVerified: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ["SCHEDULED", "LIVE", "COMPLETED"],
      default: "SCHEDULED",
    },
    currentInnings: { type: Number, default: 1, min: 1, max: 2 },
    score: {
      runs: { type: Number, default: 0, min: 0 },
      wickets: { type: Number, default: 0, min: 0, max: 10 },
      overs: { type: Number, default: 0, min: 0 },
      balls: { type: Number, default: 0, min: 0, max: 5 },
    },
    inningsScores: {
      type: [inningsScoreSchema],
      default: () => [
        { runs: 0, wickets: 0, overs: 0, balls: 0 },
        { runs: 0, wickets: 0, overs: 0, balls: 0 },
      ],
    },
    result: { type: matchResultSchema, default: () => ({}) },
    sequenceNumber: { type: Number, default: 0, min: 0 },
    startTime: { type: Date },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;
