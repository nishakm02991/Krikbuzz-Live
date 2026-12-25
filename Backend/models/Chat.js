
const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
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
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  }
);

// Fetch match messages in chronological order
chatSchema.index({ match: 1, createdAt: 1 });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;
