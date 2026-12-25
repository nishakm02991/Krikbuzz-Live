
import {
  Radio,
  Sparkles,
  Trophy,
  MapPin,
  CalendarDays,
  ArrowRight,
} from "lucide-react";

function MatchCard({
  match,
  onViewScorecard,
  onWatchLive,
  onOpenAI,
}) {
  if (!match) return null;

  const status = String(match.status || "UPCOMING").toUpperCase();

  const isLive = status === "LIVE";
  const isUpcoming = status === "UPCOMING";
  const isCompleted = status === "COMPLETED";

  const isRealMatch = match.source === "real";
  const isDemoMatch = match.source === "demo";

  const teamA = match.teamA || {};
  const teamB = match.teamB || {};

  const formatDate = (date) => {
    if (!date) return null;

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return null;

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <article className={`match-card match-card-premium ${status.toLowerCase()}`}>

      {/* CARD HEADER */}

      <div className="match-card-header">
        <div className="match-card-category">
          <Trophy size={15} />
          <span>{match.matchType || "Cricket Match"}</span>

          {isDemoMatch && (
            <span className="match-source-tag">DEMO</span>
          )}

          {isRealMatch && (
            <span className="match-source-tag">REAL</span>
          )}
        </div>

        <span className={`match-status ${status.toLowerCase()}`}>
          {isLive && <span className="match-live-dot" />}
          {isUpcoming && <CalendarDays size={13} />}
          {isCompleted && <Trophy size={13} />}

          {status}
        </span>
      </div>

      {/* MATCH DATE */}

      {match.kickoff && (
        <div className="match-card-date">
          <CalendarDays size={13} />
          {formatDate(match.kickoff)}
        </div>
      )}

      {/* TEAMS */}

      <div className="match-teams match-teams-premium">

        <div className="team match-team-premium">
          <div className="team-avatar">
            {String(teamA.name || "A").charAt(0).toUpperCase()}
          </div>

          <div className="team-details">
            <h3>{teamA.name || "Team A"}</h3>
            <p>{teamA.score || "Yet to bat"}</p>
          </div>
        </div>

        <div className="versus match-versus-premium">
          <span>VS</span>
        </div>

        <div className="team match-team-premium match-team-right">
          <div className="team-details">
            <h3>{teamB.name || "Team B"}</h3>
            <p>{teamB.score || "Yet to bat"}</p>
          </div>

          <div className="team-avatar">
            {String(teamB.name || "B").charAt(0).toUpperCase()}
          </div>
        </div>

      </div>

      {/* MATCH INFORMATION */}

      <div className="match-card-footer">
        <MapPin size={14} />
        <span>{match.venue || "Venue not available"}</span>
      </div>

      {(match.city || match.country) && (
        <div className="match-card-location">
          <MapPin size={13} />
          <span>
            {[match.city, match.country].filter(Boolean).join(", ")}
          </span>
        </div>
      )}

      {/* LIVE STATUS */}

      {isLive && (
        <div className="match-live-information">
          <span className="match-live-dot" />
          Live match information
        </div>
      )}

      {/* ACTION BUTTONS */}

      <div className="match-card-actions">

        <button
          type="button"
          className="view-scorecard-btn"
          onClick={onViewScorecard}
          disabled={!match.id}
        >
          View Scorecard
          <ArrowRight size={15} />
        </button>

        {isRealMatch && isLive && (
          <button
            type="button"
            className="watch-live-btn"
            onClick={onWatchLive}
            disabled={!match.id}
          >
            <Radio size={16} />
            Watch Live
          </button>
        )}

        {isDemoMatch && (
          <button
            type="button"
            className="ai-match-btn"
            onClick={onOpenAI}
            disabled={!match.id}
          >
            <Sparkles size={16} />
            AI Match Centre
          </button>
        )}

      </div>
    </article>
  );
}

export default MatchCard;
