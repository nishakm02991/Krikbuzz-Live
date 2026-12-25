import API from "./api";

// Get logged-in user's profile
export const getMyProfile = async () => {
  try {
    const response = await API.get("/profile/me");
    return response;
  } catch (error) {
    console.error(
      "Get Profile Error:",
      error.response?.data || error.message
    );
    throw error;
  }
};

// Update logged-in user's profile
export const updateMyProfile = async (name) => {
  try {
    const response = await API.put("/profile/me", {
      name: name.trim(),
    });

    return response;
  } catch (error) {
    console.error(
      "Update Profile Error:",
      error.response?.data || error.message
    );
    throw error;
  }
};