
const express = require("express");

const {
  registerUser,
  loginUser,
  googleLogin,
} = require("../controllers/authController");

const router = express.Router();

// FAN Registration (Google Sign-In required)
router.post("/register", registerUser);

// ADMIN Email/Password Login
router.post("/login", loginUser);

// FAN Google Sign-In
router.post("/google", googleLogin);

module.exports = router;
