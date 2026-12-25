
const { rateLimit } = require("express-rate-limit");

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  message: {
    success: false,
    message:
      "Too many authentication attempts. Please try again after 15 minutes.",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

module.exports = authRateLimit;
