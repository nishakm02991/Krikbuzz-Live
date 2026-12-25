
const Post = require("../models/Post");

// Get all community posts
const getPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("user", "name")
      .populate("comments.user", "name")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (error) {
    console.error("Get Posts Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch community posts.",
    });
  }
};

// Create a new post
const createPost = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required.",
      });
    }

    const post = await Post.create({
      user: req.user._id,
      content: content.trim(),
    });

    await post.populate("user", "name");

    res.status(201).json({
      success: true,
      message: "Post created successfully.",
      data: post,
    });
  } catch (error) {
    console.error("Create Post Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create post.",
    });
  }
};

// Like or unlike a post
const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.addToSet(userId);
    }

    await post.save();

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likesCount: post.likes.length,
      message: alreadyLiked ? "Post unliked." : "Post liked.",
    });
  } catch (error) {
    console.error("Toggle Like Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update post like.",
    });
  }
};

// Add a comment
const addComment = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required.",
      });
    }

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found.",
      });
    }

    post.comments.push({
      user: req.user._id,
      text: text.trim(),
    });

    await post.save();

    await post.populate("comments.user", "name");

    res.status(201).json({
      success: true,
      message: "Comment added successfully.",
      data: post.comments[post.comments.length - 1],
    });
  } catch (error) {
    console.error("Add Comment Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to add comment.",
    });
  }
};

module.exports = {
  getPosts,
  createPost,
  toggleLike,
  addComment,
};
