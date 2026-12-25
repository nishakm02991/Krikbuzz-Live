
import { useEffect } from "react";

import {
  Activity,
  TrendingUp,
  Clock,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";

import { useSocket } from "../context/SocketContext";

function LiveScore({ match }) {
  const {
    connected,
    liveScore,
    joinMatch,
    leaveMatch,
  } = useSocket();

  // Match ID
  const matchId =
    match?._id || match?.id || match?.matchId;

  // Join match room and leave when component unmounts
  useEffect(() => {
    if (!matchId) return;

    joinMatch(matchId);

    return () => {
      leaveMatch(matchId);
    };
  }, [matchId, joinMatch, leaveMatch]);

  if (!match) return null;

  // Merge original match data with Socket updates
  const currentMatch = {
    ...match,
    ...(liveScore || {}),
    score: {
      ...(match.score || {}),
      ...(liveScore?.score || {}),
    },
  };

  // Match Status
  const matchStatus = String(
    currentMatch.status || "SCHEDULED"
  )
    .trim()
    .toUpperCase();

  const liveStatuses = ["LIVE", "IN_PROGRESS"];
  const completedStatuses = [
    "COMPLETED",
    "FINISHED",
    "RESULT",
  ];

  const isLive =
    liveStatuses.includes(matchStatus) ||
    currentMatch.isLive === true;

  const isCompleted =
    completedStatuses.includes(matchStatus);

  const statusLabel = isCompleted
    ? "COMPLETED"
    : isLive
      ? "LIVE"
      : "UPCOMING";

  // Score Data
  const score = currentMatch.score || {};

  const runs =
    currentMatch.runs ?? score.runs ?? 0;

  const wickets =
    currentMatch.wickets ?? score.wickets ?? 0;

  const overs =
    currentMatch.overs ?? score.overs ?? "0.0";

  const runRate =
    currentMatch.runRate ?? score.runRate ?? "0.00";

  // Batting Team
  const battingTeam =
    currentMatch.battingTeam ||
    currentMatch.currentBattingTeam ||
    score.battingTeam ||
    currentMatch.teamA?.name ||
    "Batting Team";

  // Match Message
  const statusMessage = isCompleted
    ? "This match has been completed."
    : isLive
      ? "Match is currently in progress."
      : "Match is scheduled and waiting to start.";

  return (
    <section className="live-score">

      {/* Header */}
      <div className="live-score-header">
        <div className="live-score-title">
          <Activity size={21} />
          <h2>Live Score</h2>
        </div>

        <div className="live-score-status-group">
          <span
            className={`live-connection-status ${
              connected ? "connected" : "disconnected"
            }`}
            title={
              connected
                ? "Connected to live server"
                : "Disconnected from live server"
            }
          >
            {connected ? (
              <Wifi size={15} />
            ) : (
              <WifiOff size={15} />
            )}

            {connected ? "Connected" : "Reconnecting"}
          </span>

          <span
            className={`live-badge ${statusLabel.toLowerCase()}`}
          >
            {isLive && (
              <span className="live-indicator"></span>
            )}

            {statusLabel}
          </span>
        </div>
      </div>

      {/* Score Details */}
      <div className="live-score-teams">

        <div className="live-score-main">
          <div className="batting-team-label">
            <span>Batting Team</span>
          </div>

          <h3>{battingTeam}</h3>

          <p className="score-number">
            {runs}/{wickets}
          </p>

          <p className="live-over-info">
            Overs: {overs}
          </p>
        </div>

        {/* Run Rate */}
        <div className="live-score-info">
          <TrendingUp size={22} />

          <p>Run Rate</p>

          <strong>
            {Number(runRate).toFixed(2)}
          </strong>
        </div>

      </div>

      {/* Match Information */}
      <div className="live-score-footer">

        <div className="live-score-message">
          {isCompleted ? (
            <Trophy size={17} />
          ) : (
            <Clock size={17} />
          )}

          <span>{statusMessage}</span>
        </div>

        {currentMatch.matchType && (
          <span className="live-match-type">
            {currentMatch.matchType}
          </span>
        )}

      </div>

    </section>
  );
}

export default LiveScore;
