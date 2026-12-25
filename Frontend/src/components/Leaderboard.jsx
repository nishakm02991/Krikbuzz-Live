
import { useEffect, useState } from "react";

import {
  Trophy,
  Medal,
  Crown,
  Award,
  Users,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { getLeaderboard } from "../services/leaderboardService";
import { useAuth } from "../context/AuthContext";

function Leaderboard({ users: initialUsers }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(initialUsers));
  const [error, setError] = useState("");

  const { user } = useAuth();

  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    // If parent provides users, use those directly.
    if (Array.isArray(initialUsers)) {
      return;
    }

    let isMounted = true;

    const fetchLeaderboard = async () => {
      try {
        const response = await getLeaderboard();

        if (!isMounted) return;

        const leaderboardData = Array.isArray(response?.data)
          ? response.data
          : [];

        const formattedUsers = leaderboardData.map((item) => ({
          id: item._id,
          name: item.name || "Cricket Fan",
          points: Number(item.totalPoints) || 0,
          predictions: Number(item.totalPredictions) || 0,
          isCurrentUser:
            currentUserId &&
            String(item._id) === String(currentUserId),
        }));

        setUsers(formattedUsers);
        setError("");
      } catch (err) {
        console.error("Leaderboard Fetch Error:", err);

        if (isMounted) {
          setError("Unable to load leaderboard. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchLeaderboard();

    return () => {
      isMounted = false;
    };
  }, [initialUsers, currentUserId]);

  // Prefer parent-provided users when available.
  const displayUsers = Array.isArray(initialUsers)
    ? initialUsers
    : users;

  // Sort by points first, then by total predictions.
  const sortedUsers = [...displayUsers]
    .filter(Boolean)
    .sort((a, b) => {
      const pointsDifference =
        Number(b.points || 0) - Number(a.points || 0);

      if (pointsDifference !== 0) {
        return pointsDifference;
      }

      return (
        Number(b.predictions || 0) -
        Number(a.predictions || 0)
      );
    });

  const getRankIcon = (rank) => {
    if (rank === 1) return <Crown size={19} />;
    if (rank === 2) return <Medal size={19} />;
    if (rank === 3) return <Award size={19} />;

    return <span>#{rank}</span>;
  };

  const getRankClass = (rank) => {
    if (rank === 1) return "rank-gold";
    if (rank === 2) return "rank-silver";
    if (rank === 3) return "rank-bronze";

    return "rank-default";
  };

  return (
    <section className="leaderboard">
      <div className="leaderboard-header">
        <div className="leaderboard-title">
          <Trophy size={23} />

          <div>
            <h2>Top Fans Leaderboard</h2>
            <p>Cricket Prediction Champions</p>
          </div>
        </div>

        <div className="leaderboard-total">
          <Users size={17} />
          <span>{sortedUsers.length} Fans</span>
        </div>
      </div>

      {loading ? (
        <div className="leaderboard-empty">
          <LoaderCircle size={32} className="animate-spin" />
          <h3>Loading Leaderboard...</h3>
          <p>Fetching the latest fan rankings.</p>
        </div>
      ) : error && !Array.isArray(initialUsers) ? (
        <div className="leaderboard-empty">
          <AlertCircle size={36} />
          <h3>Leaderboard Unavailable</h3>
          <p>{error}</p>
        </div>
      ) : sortedUsers.length === 0 ? (
        <div className="leaderboard-empty">
          <Trophy size={38} />
          <h3>No Rankings Available</h3>
          <p>
            Participate in match predictions and earn
            points to appear on the leaderboard.
          </p>
        </div>
      ) : (
        <div className="leaderboard-list">
          {sortedUsers.map((fan, index) => {
            const rank = index + 1;
            const points = Number(fan.points) || 0;

            return (
              <div
                className={`leaderboard-item ${
                  fan.isCurrentUser ? "current-user" : ""
                }`}
                key={fan.id || fan._id || `${fan.name}-${index}`}
              >
                <div
                  className={`leaderboard-rank ${getRankClass(rank)}`}
                  aria-label={`Rank ${rank}`}
                >
                  {getRankIcon(rank)}
                </div>

                <div className="leaderboard-user-info">
                  <span className="leaderboard-name">
                    {fan.name || "Cricket Fan"}
                  </span>

                  {fan.isCurrentUser && (
                    <span className="leaderboard-you">YOU</span>
                  )}

                  {fan.predictions !== undefined && (
                    <span className="leaderboard-predictions">
                      {fan.predictions} predictions
                    </span>
                  )}
                </div>

                <div className="leaderboard-points">
                  <strong>
                    {points.toLocaleString("en-IN")}
                  </strong>
                  <span>PTS</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sortedUsers.length > 0 && !loading && (
        <div className="leaderboard-footer">
          <Medal size={16} />
          <span>
            Keep predicting and climb the rankings!
          </span>
        </div>
      )}
    </section>
  );
}

export default Leaderboard;
