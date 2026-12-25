
import { useCallback, useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  ShieldCheck,
  CalendarDays,
  Edit3,
  Save,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Trophy,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getMyProfile,
  updateMyProfile,
} from "../services/profileService";

import "./Profile.css";

function extractProfile(response) {
  const payload = response?.data ?? response;

  return (
    payload?.data?.user ||
    payload?.data ||
    payload?.user ||
    payload?.profile ||
    payload
  );
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Profile() {
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");
      setSuccess("");

      const response = await getMyProfile();
      const data = extractProfile(response);

      if (!data || typeof data !== "object" || !data.name) {
        throw new Error("Profile data not found.");
      }

      setProfile(data);
      setName(data.name || "");

      updateUser(data);
    } catch (err) {
      console.error("Profile loading error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [updateUser]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadProfile();
    }, 0);

    return () => {
      clearTimeout(timeout);
    };
  }, [loadProfile]);

  const handleUpdate = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Name cannot be empty.");
      return;
    }

    if (trimmedName.length > 80) {
      setError("Name cannot exceed 80 characters.");
      return;
    }

    if (saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await updateMyProfile(trimmedName);
      const updatedData = extractProfile(response);

      if (!updatedData || typeof updatedData !== "object") {
        throw new Error("Updated profile data not received.");
      }

      const mergedProfile = {
        ...profile,
        ...updatedData,
        name: updatedData.name || trimmedName,
      };

      setProfile(mergedProfile);
      setName(mergedProfile.name);

      updateUser(mergedProfile);

      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      console.error("Profile update error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setName(profile?.name || "");
    setEditing(false);
    setError("");
  };

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-loading">
          <RefreshCw size={28} className="spin" />
          <p>Loading your profile...</p>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <div className="profile-error">
          <AlertCircle size={28} />
          <h2>Profile Unavailable</h2>

          <p>
            {error || "Please login to view your profile."}
          </p>

          <button
            type="button"
            onClick={() => loadProfile()}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const accountActive =
    typeof profile.isActive === "boolean"
      ? profile.isActive
      : null;

  return (
    <main className="profile-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <UserRound size={30} />
        </div>

        <h1>My Profile</h1>

        <p>
          Manage your Krikbuzz Live account information.
        </p>
      </section>

      {error && (
        <div className="profile-message error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div className="profile-message success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      <section className="profile-overview">
        <div className="profile-avatar">
          {(profile.name || "N").charAt(0).toUpperCase()}
        </div>

        <div className="profile-overview-info">
          <h2>{profile.name}</h2>
          <p>{profile.email || "Email unavailable"}</p>

          <span className="profile-role">
            <ShieldCheck size={15} />
            {profile.role || "FAN"}
          </span>
        </div>

        <div className="profile-overview-actions">
          <button
            type="button"
            onClick={() => loadProfile(true)}
            disabled={refreshing || saving}
            aria-label="Refresh profile"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "spin" : ""}
            />
            Refresh
          </button>

          {!editing && (
            <button
              type="button"
              className="profile-edit-button"
              onClick={() => {
                setName(profile.name || "");
                setEditing(true);
                setSuccess("");
                setError("");
              }}
            >
              <Edit3 size={17} />
              Edit Profile
            </button>
          )}
        </div>
      </section>

      <section className="profile-details">
        <div className="profile-section-heading">
          <h2>Account Information</h2>
          <p>Your registered account details</p>
        </div>

        {editing ? (
          <form
            className="profile-edit-form"
            onSubmit={handleUpdate}
          >
            <label htmlFor="profile-name">
              Full Name
            </label>

            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder="Enter your full name"
              maxLength={80}
              required
              disabled={saving}
            />

            <label htmlFor="profile-email">
              Email Address
            </label>

            <input
              id="profile-email"
              type="email"
              value={profile.email || ""}
              disabled
              readOnly
            />

            <label htmlFor="profile-role">
              Account Role
            </label>

            <input
              id="profile-role"
              type="text"
              value={profile.role || "FAN"}
              disabled
              readOnly
            />

            <div className="profile-form-actions">
              <button
                type="submit"
                disabled={saving || !name.trim()}
              >
                {saving ? (
                  <RefreshCw size={17} className="spin" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={cancelEditing}
                disabled={saving}
              >
                <X size={17} />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-information-grid">
            <div className="profile-information-item">
              <UserRound size={20} />
              <div>
                <span>Full Name</span>
                <strong>{profile.name || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <Mail size={20} />
              <div>
                <span>Email Address</span>
                <strong>{profile.email || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <ShieldCheck size={20} />
              <div>
                <span>Account Role</span>
                <strong>{profile.role || "Not available"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <CalendarDays size={20} />
              <div>
                <span>Member Since</span>
                <strong>{formatDate(profile.createdAt)}</strong>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="profile-account-status">
        <div>
          <ShieldCheck size={22} />

          <div>
            <h3>Account Status</h3>
            <p>
              {accountActive === true
                ? "Your account is active."
                : accountActive === false
                  ? "Your account is inactive."
                  : "Account status is unavailable."}
            </p>
          </div>
        </div>

        <span
          className={
            accountActive === true
              ? "profile-status-active"
              : accountActive === false
                ? "profile-status-inactive"
                : ""
          }
        >
          {accountActive === true
            ? "ACTIVE"
            : accountActive === false
              ? "INACTIVE"
              : "UNKNOWN"}
        </span>
      </section>

      <section className="profile-note">
        <Trophy size={20} />

        <p>
          Your prediction points and achievements are
          available through the Fan Leaderboard.
        </p>
      </section>
    </main>
  );
}

export default Profile;
