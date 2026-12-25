
import { useCallback, useEffect, useState } from "react";

import {
  Trophy,
  Medal,
  Target,
  RefreshCw,
  Users,
  AlertCircle,
  TrendingUp,
  Crown,
  Award,
} from "lucide-react";

import { getLeaderboard } from "../services/leaderboardService";
import { useAuth } from "../context/AuthContext";

import "./LeaderboardPage.css";

function LeaderboardPage() {
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Load Leaderboard Data
  const loadLeaderboard = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response = await getLeaderboard();

        const leaderboardData = Array.isArray(response.data)
          ? response.data
          : [];

        const currentUserId = user?._id || user?.id;

        const formattedUsers = leaderboardData
          .map((item) => ({
            id: item._id,
            name: item.name || "Cricket Fan",
            points: Number(item.totalPoints) || 0,
            predictions: Number(item.totalPredictions) || 0,
            isCurrentUser:
              currentUserId &&
              String(item._id) === String(currentUserId),
          }))
          .sort(
            (a, b) =>
              b.points - a.points ||
              b.predictions - a.predictions
          );

        setUsers(formattedUsers);
      } catch (err) {
        console.error("Leaderboard loading error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load leaderboard. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  // Initial Loading
  useEffect(() => {
    const timer = setTimeout(() => {
      loadLeaderboard();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadLeaderboard]);

  // Statistics
  const topFan = users[0];

  const totalPoints = users.reduce(
    (total, fan) => total + fan.points,
    0
  );

  const totalPredictions = users.reduce(
    (total, fan) => total + fan.predictions,
    0
  );

  return (
    <main className="leaderboard-page">

      {/* HERO SECTION */}

      <section className="page-heading">

        <div className="page-heading-icon">
          <Trophy size={32} />
        </div>

        <div className="leaderboard-heading-content">
          <span className="leaderboard-eyebrow">
            KRIKBUZZ LIVE COMMUNITY
          </span>

          <h1>Fan Leaderboard</h1>

          <p>
            Predict match results, earn points and compete
            with cricket fans.
          </p>
        </div>

        <div className="leaderboard-heading-decoration">
          <Trophy size={115} />
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={() => loadLeaderboard(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>

      </section>

      {/* STATISTICS */}

      <section className="leaderboard-stats">

        <div className="leaderboard-stat">
          <div className="leaderboard-stat-icon top-fan-icon">
            <Medal size={25} />
          </div>

          <div>
            <h3>Top Fan</h3>

            <p>
              {loading
                ? "Loading..."
                : topFan?.name || "No Rankings Yet"}
            </p>

            <span className="stat-description">
              Current leaderboard leader
            </span>
          </div>
        </div>

        <div className="leaderboard-stat">
          <div className="leaderboard-stat-icon points-icon">
            <Target size={25} />
          </div>

          <div>
            <h3>Top Fan Points</h3>

            <p>
              {loading ? "..." : topFan?.points ?? 0}
            </p>

            <span className="stat-description">
              Highest prediction points
            </span>
          </div>
        </div>

        <div className="leaderboard-stat">
          <div className="leaderboard-stat-icon players-icon">
            <Users size={25} />
          </div>

          <div>
            <h3>Total Players</h3>

            <p>{loading ? "..." : users.length}</p>

            <span className="stat-description">
              Ranked cricket fans
            </span>
          </div>
        </div>

        <div className="leaderboard-stat">
          <div className="leaderboard-stat-icon predictions-icon">
            <TrendingUp size={25} />
          </div>

          <div>
            <h3>Total Predictions</h3>

            <p>{loading ? "..." : totalPredictions}</p>

            <span className="stat-description">
              Evaluated predictions
            </span>
          </div>
        </div>

      </section>

      {/* LEADERBOARD CONTENT */}

      <section className="leaderboard-main-section">

        <div className="leaderboard-section-heading">

          <div>
            <span className="section-eyebrow">
              COMMUNITY RANKINGS
            </span>

            <h2>
              <Trophy size={23} />
              Top Fans Leaderboard
            </h2>

            <p>
              Cricket Prediction Champions
            </p>
          </div>

          <div className="leaderboard-total-badge">
            <Users size={17} />
            {loading ? "..." : users.length} Fans
          </div>

        </div>

        {loading ? (

          <div className="leaderboard-loading">
            <RefreshCw size={30} className="spin" />

            <p>Loading leaderboard...</p>

            <span>
              Fetching cricket fan rankings
            </span>
          </div>

        ) : error ? (

          <div className="leaderboard-error">

            <AlertCircle size={30} />

            <h3>Unable to Load Leaderboard</h3>

            <p>{error}</p>

            <button
              type="button"
              onClick={() => loadLeaderboard(true)}
              disabled={refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "spin" : ""}
              />

              Try Again
            </button>

          </div>

        ) : users.length === 0 ? (

          <div className="leaderboard-empty">

            <div className="empty-icon">
              <Trophy size={40} />
            </div>

            <h3>No Rankings Available</h3>

            <p>
              No evaluated predictions are available yet.
              Start predicting and become the first champion!
            </p>

          </div>

        ) : (

          <>
            {/* TOP THREE PODIUM */}

            <div className="leaderboard-podium-section">

              <div className="podium-heading">
                <Crown size={22} />

                <h3>Top Prediction Champions</h3>
              </div>

              <div className="leaderboard-podium">

                {users.slice(0, 3).map((fan, index) => {
                  const rank = index + 1;

                  const RankIcon =
                    rank === 1
                      ? Crown
                      : rank === 2
                      ? Medal
                      : Award;

                  return (
                    <div
                      key={fan.id}
                      className={`podium-card podium-rank-${rank}`}
                    >

                      <div className="podium-rank-icon">
                        <RankIcon size={25} />
                      </div>

                      <div className="podium-avatar">
                        {fan.name.charAt(0).toUpperCase()}
                      </div>

                      <span className="podium-rank">
                        RANK #{rank}
                      </span>

                      <h4>{fan.name}</h4>

                      <p className="podium-points">
                        {fan.points} <span>PTS</span>
                      </p>

                      <span className="podium-predictions">
                        {fan.predictions} Predictions
                      </span>

                      {fan.isCurrentUser && (
                        <span className="current-user-label">
                          YOU
                        </span>
                      )}

                    </div>
                  );
                })}

              </div>
            </div>

            {/* COMPLETE RANKING LIST */}

            <div className="leaderboard-table-section">

              <div className="leaderboard-table-heading">
                <div>
                  <h3>All Fan Rankings</h3>

                  <p>
                    Compete with fans and climb the rankings.
                  </p>
                </div>

                <span>
                  {users.length} Participants
                </span>
              </div>

              <div className="leaderboard-table-wrapper">

                <table className="leaderboard-table">

                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Fan</th>
                      <th>Predictions</th>
                      <th>Total Points</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((fan, index) => {

                      const rank = index + 1;

                      return (
                        <tr
                          key={fan.id}
                          className={
                            fan.isCurrentUser
                              ? "current-user-row"
                              : ""
                          }
                        >

                          <td>
                            <span className="rank-number">
                              {rank === 1 ? (
                                <Crown size={18} />
                              ) : rank === 2 ? (
                                <Medal size={18} />
                              ) : rank === 3 ? (
                                <Award size={18} />
                              ) : (
                                `#${rank}`
                              )}
                            </span>
                          </td>

                          <td>
                            <div className="fan-name-cell">

                              <div className="fan-avatar">
                                {fan.name.charAt(0).toUpperCase()}
                              </div>

                              <div>
                                <strong>{fan.name}</strong>

                                {fan.isCurrentUser && (
                                  <span className="you-label">
                                    You
                                  </span>
                                )}
                              </div>

                            </div>
                          </td>

                          <td>
                            <span className="prediction-count">
                              {fan.predictions}
                            </span>
                          </td>

                          <td>
                            <strong className="fan-points">
                              {fan.points} PTS
                            </strong>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>

                </table>

              </div>

            </div>

            <div className="leaderboard-motivation">
              <Trophy size={23} />

              <div>
                <h3>Keep Predicting. Keep Winning!</h3>

                <p>
                  Every prediction is a new opportunity
                  to climb the leaderboard.
                </p>
              </div>
            </div>

          </>

        )}

      </section>

      {/* FOOTER NOTE */}

      <div className="leaderboard-bottom-info">

        <div className="leaderboard-info-icon">
          <Award size={20} />
        </div>

        <p>
          Rankings are calculated using users' recorded
          prediction points.
        </p>

        <span>
          Total Community Points: {loading ? "..." : totalPoints}
        </span>

      </div>

    </main>
  );
}

export default LeaderboardPage;
