
const express = require("express");

const {
  sendMessage,
  getMessages,
} = require("../controllers/chatController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Get Match Chat Messages (Public)
router.get("/:matchId", getMessages);

// Send Chat Message (Authenticated FAN only)
router.post(
  "/:matchId",
  protect,
  authorizeRoles("FAN"),
  sendMessage
);

module.exports = router;
