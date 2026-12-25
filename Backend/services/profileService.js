
import API from "./api";

// Get logged-in user's profile
export const getMyProfile = async () => {
  const response = await API.get("/profile/me");
  return response.data;
};

// Update logged-in user's profile
export const updateMyProfile = async (name) => {
  const response = await API.put("/profile/me", {
    name,
  });

  return response.data;
};
