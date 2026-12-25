
const ChatMessage = require("../models/ChatMessage");
const Match = require("../models/Match");

const {
  moderateMessageCompletely,
} = require("../services/moderationService");

const {
  emitChatMessage,
} = require("../services/chatSocketService");

// Send Match Chat Message
const sendMessage = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { message } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message.",
      });
    }

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    // Rule-Based + Gemini AI Moderation
    const moderation = await moderateMessageCompletely(
      message.trim()
    );

    if (!moderation.approved) {
      return res.status(422).json({
        success: false,
        message: moderation.reason,
      });
    }

    const chatMessage = await ChatMessage.create({
      match: matchId,
      user: req.user._id,
      message: message.trim(),
      isModerated: true,
      moderationStatus: "APPROVED",
    });

    await emitChatMessage(chatMessage._id);

    const savedMessage = await ChatMessage.findById(
      chatMessage._id
    ).populate("user", "name");

    return res.status(201).json({
      success: true,
      message: "Chat message sent successfully!",
      chatMessage: savedMessage,
    });
  } catch (error) {
    console.error("Chat Message Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send chat message.",
    });
  }
};

// Get Match Chat Messages
const getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findById(matchId);

    if (!match) {
      return res.status(404).json({
        success: false,
        message: "Match not found.",
      });
    }

    const messages = await ChatMessage.find({
      match: matchId,
      moderationStatus: "APPROVED",
    })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error("Get Chat Messages Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch chat messages.",
    });
  }
};

module.exports = {
  sendMessage,
  getMessages,
};
