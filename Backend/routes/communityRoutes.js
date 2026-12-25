
const express = require("express");

const {
  getPosts,
  createPost,
  toggleLike,
  addComment,
} = require("../controllers/communityController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Get all community posts
router.get("/posts", getPosts);

// Create a new community post
router.post("/posts", protect, createPost);

// Like or unlike a community post
router.post("/posts/:postId/like", protect, toggleLike);

// Add a comment to a community post
router.post("/posts/:postId/comments", protect, addComment);

module.exports = router;
