
import API from "./api";

// Get all community posts
export const getCommunityPosts = async () => {
  const response = await API.get("/community");
  return response.data;
};

// Create a new post
export const createCommunityPost = async (content) => {
  const response = await API.post("/community", { content });
  return response.data;
};

// Like or unlike a post
export const toggleCommunityLike = async (postId) => {
  const response = await API.put(
    `/community/${encodeURIComponent(postId)}/like`
  );

  return response.data;
};

// Add a comment
export const addCommunityComment = async (postId, text) => {
  const response = await API.post(
    `/community/${encodeURIComponent(postId)}/comments`,
    { text }
  );

  return response.data;
};
