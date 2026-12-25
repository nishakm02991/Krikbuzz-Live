
import API from "./api";

// Get all community posts
export const getCommunityPosts = async () => {
  try {
    const response = await API.get("/community/posts");
    return response;
  } catch (error) {
    console.error("Get Community Posts Error:", error);
    throw error;
  }
};

// Create a new community post
export const createCommunityPost = async (content) => {
  try {
    const response = await API.post("/community/posts", {
      content: content.trim(),
    });
    return response;
  } catch (error) {
    console.error("Create Community Post Error:", error);
    throw error;
  }
};

// Like or unlike a community post
export const toggleCommunityLike = async (postId) => {
  try {
    const response = await API.post(
      `/community/posts/${postId}/like`
    );
    return response;
  } catch (error) {
    console.error("Toggle Community Like Error:", error);
    throw error;
  }
};

// Add a comment to a community post
export const addCommunityComment = async (postId, text) => {
  try {
    const response = await API.post(
      `/community/posts/${postId}/comments`,
      {
        text: text.trim(),
      }
    );
    return response;
  } catch (error) {
    console.error("Add Community Comment Error:", error);
    throw error;
  }
};
