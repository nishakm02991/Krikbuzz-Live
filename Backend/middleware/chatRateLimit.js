
const { rateLimit } = require("express-rate-limit");

const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,

  limit: 5,

  message: {
    success: false,
    message: "Too many chat messages. Please try again after one minute.",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

module.exports = chatRateLimit;
