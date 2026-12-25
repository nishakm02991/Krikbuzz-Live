
import {
  Activity,
  CalendarDays,
  Clock3,
  MapPin,
  Radio,
  Sparkles,
  Trophy,
  Eye,
} from "lucide-react";

import "./MatchCard.css";

function MatchCard({
  match,
  onViewScorecard,
  onWatchLive,
  onOpenAI,
}) {
  if (!match) return null;

  const isLive = match.status === "LIVE";
  const isUpcoming = match.status === "UPCOMING";
  const isCompleted = match.status === "COMPLETED";
  const isDemo = match.source === "demo";

  const formatDate = (date) => {
    if (!date) return "Schedule unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Schedule unavailable";

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <article className="match-card">
      <div className="match-card-top">
        <div className="match-card-type">
          <Trophy size={14} />
          <span>{match.matchType || "Cricket Match"}</span>
        </div>

        <div className={`match-status ${match.status?.toLowerCase()}`}>
          {isLive && <span className="match-live-dot" />}
          {isLive && <Radio size={13} />}
          {isUpcoming && <CalendarDays size={13} />}
          {isCompleted && <Activity size={13} />}
          {match.status || "UPCOMING"}
        </div>
      </div>

      <div className="match-card-source">
        <span className={isDemo ? "demo-source" : "real-source"}>
          {isDemo ? "DEMO MATCH" : "LIVE CRICKET DATA"}
        </span>
      </div>

      <div className="match-teams">
        <div className="match-team">
          <div className="match-team-avatar">
            {(match.teamA?.name || "A").charAt(0).toUpperCase()}
          </div>

          <div className="match-team-details">
            <h3>{match.teamA?.name || "Team A"}</h3>
            <strong>{match.teamA?.score || "Yet to bat"}</strong>
          </div>
        </div>

        <div className="match-vs">VS</div>

        <div className="match-team">
          <div className="match-team-avatar">
            {(match.teamB?.name || "B").charAt(0).toUpperCase()}
          </div>

          <div className="match-team-details">
            <h3>{match.teamB?.name || "Team B"}</h3>
            <strong>{match.teamB?.score || "Yet to bat"}</strong>
          </div>
        </div>
      </div>

      <div className="match-card-divider" />

      <div className="match-card-info">
        <div>
          <MapPin size={15} />
          <span>{match.venue || "Venue not available"}</span>
        </div>

        {match.kickoff && (
          <div>
            <Clock3 size={15} />
            <span>{formatDate(match.kickoff)}</span>
          </div>
        )}
      </div>

      <div className="match-card-actions">
        <button
          type="button"
          className="match-action-button scorecard-button"
          onClick={onViewScorecard}
        >
          <Eye size={15} />
          Scorecard
        </button>

        {isLive && !isDemo && (
          <button
            type="button"
            className="match-action-button watch-live-button"
            onClick={onWatchLive}
          >
            <Radio size={15} />
            Watch Live
          </button>
        )}

        {isDemo && (
          <button
            type="button"
            className="match-action-button ai-match-button"
            onClick={onOpenAI}
          >
            <Sparkles size={15} />
            AI Match Centre
          </button>
        )}
      </div>
    </article>
  );
}

export default MatchCard;
