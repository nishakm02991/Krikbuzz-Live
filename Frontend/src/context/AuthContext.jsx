
import {
  createContext,
  useContext,
  useState,
  useCallback,
} from "react";

import API from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("krikbuzz_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem("krikbuzz_user");
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("krikbuzz_token");
  });

  // Save authenticated user and JWT
  const saveAuthentication = (responseData) => {
    const {
      token: authToken,
      user: loggedInUser,
    } = responseData;

    if (!authToken || !loggedInUser) {
      throw new Error("Invalid authentication response from server.");
    }

    localStorage.setItem("krikbuzz_token", authToken);
    localStorage.setItem(
      "krikbuzz_user",
      JSON.stringify(loggedInUser)
    );

    setToken(authToken);
    setUser(loggedInUser);

    return responseData;
  };

  // ADMIN Email/Password Login
  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email,
      password,
    });

    return saveAuthentication(response.data);
  };

  // FAN Google Login
  const loginWithGoogle = async (credential) => {
    if (!credential) {
      throw new Error("Google authentication credential is missing.");
    }

    const response = await API.post("/auth/google", {
      credential,
    });

    return saveAuthentication(response.data);
  };

  // FAN Registration disabled; Google Sign-In required
  const register = async () => {
    throw new Error("Please use Continue with Google to register.");
  };

  // Update logged-in user's profile
  const updateUser = useCallback((updatedDetails) => {
    setUser((previousUser) => {
      if (!previousUser) return previousUser;

      const updatedUser = {
        ...previousUser,
        ...updatedDetails,
      };

      localStorage.setItem(
        "krikbuzz_user",
        JSON.stringify(updatedUser)
      );

      return updatedUser;
    });
  }, []);

  // Logout
  const logout = () => {
    localStorage.removeItem("krikbuzz_token");
    localStorage.removeItem("krikbuzz_user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        loginWithGoogle,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export default AuthContext;
