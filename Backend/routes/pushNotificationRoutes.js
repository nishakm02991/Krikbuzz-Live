
const express = require("express");

const {
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} = require("../controllers/pushNotificationController");

const {
  getVapidPublicKey,
} = require("../controllers/vapidController");

const {
  protect,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Get Public VAPID Key
router.get(
  "/public-key",
  getVapidPublicKey
);

// Subscribe
router.post(
  "/subscribe",
  protect,
  subscribeToPushNotifications
);

// Unsubscribe
router.post(
  "/unsubscribe",
  protect,
  unsubscribeFromPushNotifications
);

module.exports = router;
