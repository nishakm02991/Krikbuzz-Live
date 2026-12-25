
const {
  moderateMessageWithAI,
} = require("./aiModerationService");

const blockedWords = [
  "abuseword1",
  "abuseword2",
  "spamword1",
];

const normalizeMessage = (message) => {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

// Rule-Based Moderation
const moderateMessage = (message) => {
  if (typeof message !== "string" || !message.trim()) {
    return {
      approved: false,
      reason: "Message cannot be empty.",
    };
  }

  if (message.length > 300) {
    return {
      approved: false,
      reason: "Message exceeds the 300 character limit.",
    };
  }

  const normalizedMessage = normalizeMessage(message);
  const words = normalizedMessage.split(" ");

  const matchedWord = blockedWords.find((word) =>
    words.includes(word)
  );

  if (matchedWord) {
    return {
      approved: false,
      reason: "Message contains inappropriate language.",
    };
  }

  if (/(.)\1{7,}/i.test(message)) {
    return {
      approved: false,
      reason: "Repeated characters are not allowed.",
    };
  }

  const links = message.match(/https?:\/\/\S+/gi) || [];

  if (links.length > 1) {
    return {
      approved: false,
      reason: "Multiple links are not allowed.",
    };
  }

  return {
    approved: true,
    reason: "Basic moderation passed.",
  };
};

// Combined Rule-Based + AI Moderation
const moderateMessageCompletely = async (message) => {
  const basicCheck = moderateMessage(message);

  if (!basicCheck.approved) {
    return basicCheck;
  }

  // AI moderation failure must never auto-approve a message.
  try {
    const aiCheck = await moderateMessageWithAI(message);

    return {
      approved: aiCheck.approved,
      reason: aiCheck.reason,
    };
  } catch (error) {
    console.error("AI Moderation Failed:", error.message);

    return {
      approved: false,
      reason: "Message could not be verified. Please try again.",
    };
  }
};

module.exports = {
  moderateMessage,
  moderateMessageCompletely,
};
