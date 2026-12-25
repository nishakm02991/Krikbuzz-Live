
const mongoose = require("mongoose");

const highlightSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    videoUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const matchMediaSchema = new mongoose.Schema(
  {
    // Supports external UUIDs and local MongoDB match IDs.
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
      maxlength: 100,
    },

    homeTeam: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },

    awayTeam: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },

    // Only administrator-approved official sources.
    liveStream: {
      videoUrl: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1000,
      },
      sourceName: {
        type: String,
        default: "",
        trim: true,
        maxlength: 100,
      },
      isOfficial: {
        type: Boolean,
        default: false,
      },
    },

    commentary: {
      commentaryUrl: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1000,
      },
      sourceName: {
        type: String,
        default: "",
        trim: true,
        maxlength: 100,
      },
      isOfficial: {
        type: Boolean,
        default: false,
      },
    },

    highlights: {
      type: [highlightSchema],
      default: [],
      validate: {
        validator: (items) => items.length <= 20,
        message: "Maximum 20 highlights are allowed.",
      },
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const MatchMedia = mongoose.model(
  "MatchMedia",
  matchMediaSchema
);

module.exports = MatchMedia;
