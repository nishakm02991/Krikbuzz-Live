
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  Trophy,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";

import { useAuth } from "../context/AuthContext";
import "./Register.css";

function Register() {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setLoading(true);

    try {
      if (!credentialResponse.credential) {
        throw new Error("Google authentication failed.");
      }

      const response = await loginWithGoogle(
        credentialResponse.credential
      );

      if (response.user.role !== "FAN") {
        throw new Error("Please use the administrator login.");
      }

      navigate("/", { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google Sign-In was unsuccessful. Please try again.");
  };

  return (
    <main className="register-page">
      <div className="register-background">
        <div className="register-glow register-glow-one"></div>
        <div className="register-glow register-glow-two"></div>

        <div className="register-decoration">
          <Trophy size={260} />
        </div>
      </div>

      <div className="register-container">
        <section className="register-side-content">
          <div className="register-brand">
            <Link to="/" className="register-logo">
              <span className="register-logo-icon">
                <Activity size={27} />
              </span>

              <span>
                Krikbuzz <strong>Live</strong>
              </span>
            </Link>

            <span className="register-brand-tag">
              <Radio size={13} />
              THE HOME OF CRICKET
            </span>
          </div>

          <span className="register-side-label">
            <Trophy size={17} />
            EXPERIENCE CRICKET DIFFERENTLY
          </span>

          <h2>
            Every Match.
            <br />
            Every Moment.
            <br />
            <span>One Community.</span>
          </h2>

          <p>
            Follow the action, explore match insights and connect
            with cricket fans through Krikbuzz Live.
          </p>

          <div className="register-features">
            <div className="register-feature">
              <div>
                <Radio size={19} />
              </div>

              <span>
                <strong>Live Cricket Updates</strong>
                <small>Stay connected with match action.</small>
              </span>
            </div>

            <div className="register-feature">
              <div>
                <Activity size={19} />
              </div>

              <span>
                <strong>Cricket Insights</strong>
                <small>Explore scores and match information.</small>
              </span>
            </div>
          </div>
        </section>

        <section className="register-card">
          <div className="register-heading">
            <span className="register-overline">
              JOIN THE COMMUNITY
            </span>

            <h1>Create Your Account</h1>

            <p>
              Sign up securely using your verified Google account.
            </p>
          </div>

          <div className="register-google-section">
            <div className="register-google-button">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                text="signup_with"
                shape="rectangular"
                theme="outline"
                size="large"
                width="320"
                useOneTap={false}
              />
            </div>

            {loading && (
              <p className="register-loading">
                Creating your account...
              </p>
            )}

            {error && (
              <div
                className="register-message register-error"
                role="alert"
              >
                {error}
              </div>
            )}
          </div>

          <div className="register-security">
            <ShieldCheck size={16} />
            <span>
              Google verifies your email. We never ask for your
              Google password.
            </span>
          </div>

          <div className="register-divider">
            <span></span>
            <p>ALREADY A MEMBER?</p>
            <span></span>
          </div>

          <p className="register-login">
            Already have an account?{" "}
            <Link to="/login">Login</Link>
          </p>

          <Link to="/" className="register-back">
            <span>←</span> Back to Home
          </Link>
        </section>
      </div>
    </main>
  );
}

export default Register;
