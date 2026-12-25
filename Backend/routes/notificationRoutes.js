
const express = require("express");

const {
  getPublicKey,
  subscribe,
  unsubscribe,
} = require("../controllers/notificationController");

const {
  protect,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Get VAPID Public Key
router.get("/public-key", getPublicKey);

// Subscribe to Push Notifications
router.post("/subscribe", protect, subscribe);

// Unsubscribe from Push Notifications
router.post("/unsubscribe", protect, unsubscribe);

module.exports = router;
