
const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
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

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    isModerated: {
      type: Boolean,
      default: false,
    },

    moderationStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  }
);

chatMessageSchema.index({ match: 1, createdAt: -1 });

const ChatMessage = mongoose.model(
  "ChatMessage",
  chatMessageSchema
);

module.exports = ChatMessage;
