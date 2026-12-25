
import { useState } from "react";
import {
  Search,
  Users,
  UserRound,
  RefreshCw,
  AlertCircle,
  Shield,
  MapPin,
  Calendar,
  Trophy,
  ArrowLeft,
  Activity,
} from "lucide-react";

import {
  searchPlayers,
  getPlayerProfile,
} from "../services/playerService";

import "./Players.css";

function getPlayerId(player) {
  return (
    player?.id ||
    player?.player_id ||
    player?._id ||
    player?.uuid ||
    ""
  );
}

function getPlayerName(player) {
  return (
    player?.name ||
    player?.full_name ||
    player?.player_name ||
    player?.display_name ||
    "Unknown Player"
  );
}

function getPlayerTeam(player) {
  return (
    player?.team?.name ||
    player?.team_name ||
    player?.country ||
    player?.nationality ||
    "Team unavailable"
  );
}

function getPlayerRole(player) {
  return (
    player?.role ||
    player?.playing_role ||
    player?.position ||
    "Role unavailable"
  );
}

function Players() {
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");

  const handleSearch = async (event) => {
    event.preventDefault();

    if (!search.trim()) {
      setError("Please enter a player name.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setProfileError("");
      setSelectedPlayer(null);
      setPlayers([]);

      const response = await searchPlayers(search.trim());

      const payload =
        response?.data?.data ??
        response?.data ??
        response;

      const result = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.players)
          ? payload.players
          : [];

      setPlayers(result);

      if (result.length === 0) {
        setError("No players found. Try another player name.");
      }
    } catch (err) {
      console.error("Player search error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to search players. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerClick = async (player) => {
    const playerId = getPlayerId(player);

    if (!playerId) {
      setProfileError("Player profile ID is not available.");
      return;
    }

    try {
      setProfileLoading(true);
      setProfileError("");
      setSelectedPlayer(null);

      const response = await getPlayerProfile(playerId);

      const payload =
        response?.data?.data ??
        response?.data ??
        response;

      setSelectedPlayer(payload);
    } catch (err) {
      console.error("Player profile error:", err);

      setProfileError(
        err.response?.data?.message ||
          "Unable to load player profile."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const profile =
    selectedPlayer?.player ||
    selectedPlayer?.profile ||
    selectedPlayer;

  const profileName = getPlayerName(profile);

  return (
    <main className="players-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Users size={30} />
        </div>

        <h1>Cricket Players</h1>

        <p>
          Search cricket players and explore their available
          profiles and career information.
        </p>
      </section>

      <section className="players-overview">
        <div className="player-overview-card">
          <Shield size={25} />

          <div>
            <h3>{players.length}</h3>
            <p>Players Found</p>
          </div>
        </div>

        <div className="player-overview-card">
          <UserRound size={25} />

          <div>
            <h3>{selectedPlayer ? "1" : "0"}</h3>
            <p>Selected Profile</p>
          </div>
        </div>
      </section>

      <section className="players-toolbar">
        <form
          className="players-search"
          onSubmit={handleSearch}
        >
          <Search size={19} />

          <input
            type="search"
            placeholder="Search player name..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <button
            type="submit"
            disabled={loading || !search.trim()}
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
      </section>

      {error && (
        <div className="players-message">
          <AlertCircle size={24} />
          <p>{error}</p>
        </div>
      )}

      {loading && (
        <div className="players-message">
          <RefreshCw size={26} className="spin" />
          <p>Searching cricket players...</p>
        </div>
      )}

      {!loading && players.length > 0 && (
        <section className="players-grid">
          {players.map((player, index) => {
            const playerId = getPlayerId(player);

            return (
              <article
                className="player-card"
                key={
                  playerId ||
                  `${getPlayerName(player)}-${index}`
                }
              >
                <div className="player-avatar">
                  <UserRound size={34} />
                </div>

                <div className="player-card-info">
                  <h2>{getPlayerName(player)}</h2>
                  <p>{getPlayerTeam(player)}</p>
                </div>

                <div className="player-card-stats">
                  <span>{getPlayerRole(player)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayerClick(player)}
                  disabled={!playerId || profileLoading}
                >
                  View Profile
                </button>
              </article>
            );
          })}
        </section>
      )}

      {profileLoading && (
        <div className="players-message">
          <RefreshCw size={26} className="spin" />
          <p>Loading player profile...</p>
        </div>
      )}

      {profileError && (
        <div className="players-message">
          <AlertCircle size={24} />
          <p>{profileError}</p>
        </div>
      )}

      {selectedPlayer && (
        <section className="player-profile-section">
          <div className="player-profile-heading">
            <div>
              <UserRound size={25} />
              <h2>Player Profile</h2>
            </div>

            <button
              type="button"
              onClick={() => setSelectedPlayer(null)}
            >
              <ArrowLeft size={17} />
              Back
            </button>
          </div>

          <article className="player-profile-card">
            <div className="player-profile-avatar">
              <UserRound size={48} />
            </div>

            <div className="player-profile-info">
              <h2>{profileName}</h2>

              <p>
                <Shield size={16} />
                {getPlayerTeam(profile)}
              </p>

              <p>
                <Activity size={16} />
                {getPlayerRole(profile)}
              </p>
            </div>
          </article>

          <div className="player-profile-details">
            <div>
              <MapPin size={20} />
              <span>Country</span>
              <strong>
                {profile?.country ||
                  profile?.nationality ||
                  "Unavailable"}
              </strong>
            </div>

            <div>
              <Calendar size={20} />
              <span>Date of Birth</span>
              <strong>
                {profile?.date_of_birth ||
                  profile?.dob ||
                  "Unavailable"}
              </strong>
            </div>

            <div>
              <Trophy size={20} />
              <span>Playing Role</span>
              <strong>{getPlayerRole(profile)}</strong>
            </div>
          </div>

          <p className="players-note">
            Only profile information returned by the cricket
            data provider is displayed. Unavailable statistics
            are not replaced with sample values.
          </p>
        </section>
      )}

      {!loading &&
        !error &&
        players.length === 0 &&
        !selectedPlayer && (
          <div className="players-message">
            <UserRound size={32} />

            <p>
              Search for a cricket player to view their profile.
            </p>
          </div>
        )}

      <p className="players-note">
        Player search and profile availability depend on the
        connected cricket data provider.
      </p>
    </main>
  );
}

export default Players;
