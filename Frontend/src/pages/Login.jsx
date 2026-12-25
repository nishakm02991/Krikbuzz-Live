
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";

import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // ADMIN Login
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await login(email.trim(), password);

      if (response.user.role === "ADMIN") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // FAN Google Login
  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setGoogleLoading(true);

    try {
      if (!credentialResponse.credential) {
        throw new Error("Google authentication failed.");
      }

      const response = await loginWithGoogle(
        credentialResponse.credential
      );

      if (response.user.role === "FAN") {
        navigate("/", { replace: true });
      } else {
        setError("Please use the administrator login.");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Google login failed. Please try again."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google Sign-In was unsuccessful. Please try again.");
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <Link to="/" className="login-logo">
          <Activity size={34} />
          <span>Krikbuzz Live</span>
        </Link>

        <div className="login-heading">
          <h1>Welcome Back!</h1>
          <p>
            Sign in to continue your cricket experience.
          </p>
        </div>

        <div className="login-google-section">
          <h2>Fan Login</h2>

          <p className="login-description">
            Continue securely with your Google account.
          </p>

          <div className="google-button-wrapper">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              text="continue_with"
              shape="rectangular"
              theme="outline"
              size="large"
              width="320"
              useOneTap={false}
            />
          </div>

          {googleLoading && (
            <p className="login-loading">
              Signing in with Google...
            </p>
          )}
        </div>

        <div className="login-divider">
          <span>ADMIN ACCESS</span>
        </div>

        <div className="admin-login-heading">
          <ShieldCheck size={19} />
          <h2>Administrator Login</h2>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="email">Admin Email Address</label>

          <div className="login-input">
            <Mail size={19} />

            <input
              id="email"
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <label htmlFor="password">Password</label>

          <div className="login-input">
            <Lock size={19} />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="login-password-toggle"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Admin Login"}
          </button>
        </form>

        <p className="login-security-note">
          Fan accounts require a verified Google account.
        </p>

        <Link to="/" className="login-back">
          Back to Home
        </Link>
      </section>
    </main>
  );
}

export default Login;
