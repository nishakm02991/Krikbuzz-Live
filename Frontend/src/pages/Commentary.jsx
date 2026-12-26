
import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  RefreshCw,
  Radio,
  AlertCircle,
  Bot,
  Clock,
  CalendarDays,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import { getAICommentary } from "../services/aiService";
import { getCricketMatches } from "../services/cricketService";
import "./Commentary.css";

// ========================================
// HELPERS
// ========================================

const getTeamName = (team) => {
  if (typeof team === "string") return team;

  return (
    team?.name ||
    team?.short_name ||
    team?.shortName ||
    "TBA"
  );
};

const getMatchId = (match) =>
  match?.id || match?.match_id || null;

const getMatchLabel = (match) => {
  return `${getTeamName(match.home)} vs ${getTeamName(match.away)}`;
};

// ========================================
// EXTRACT AI COMMENTARY
// ========================================

function extractCommentary(response) {
  const data =
    response?.data?.data ??
    response?.data ??
    response;

  if (!data) return [];

  if (typeof data === "string") {
    return [{ id: "commentary-1", text: data }];
  }

  if (Array.isArray(data)) {
    return data
      .map((item, index) => ({
        id: item.id || item._id || `commentary-${index}`,
        text:
          typeof item === "string"
            ? item
            : item.commentary ||
              item.content ||
              item.message ||
              item.text ||
              "",
        time: item.time || item.createdAt || item.timestamp,
      }))
      .filter((item) => item.text);
  }

  const entries =
    data.commentaries ||
    data.comments ||
    data.entries ||
    data.history;

  if (Array.isArray(entries)) {
    return extractCommentary(entries);
  }

  const text =
    data.commentary ||
    data.summary ||
    data.content ||
    data.message ||
    data.text;

  return text
    ? [
        {
          id: data.id || data._id || "commentary-1",
          text,
          time: data.createdAt || data.timestamp,
        },
      ]
    : [];
}

function formatTime(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// ========================================
// COMMENTARY PAGE
// ========================================

function Commentary() {
  const [matches, setMatches] = useState([]);
  const [selectedMatchId, setSelectedMatchId] = useState("");

  const [commentary, setCommentary] = useState([]);

  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [matchError, setMatchError] = useState("");

  // ======================================
  // LOAD REAL PROVIDER MATCHES
  // ======================================

  const loadMatches = useCallback(async () => {
    try {
      setMatchError("");

      const response = await getCricketMatches();
      const data = response?.data || {};

      const allMatches = [
        ...(Array.isArray(data.live)
          ? data.live.map((match) => ({
              ...match,
              commentaryStatus: "LIVE",
            }))
          : []),

        ...(Array.isArray(data.upcoming)
          ? data.upcoming.map((match) => ({
              ...match,
              commentaryStatus: "UPCOMING",
            }))
          : []),

        ...(Array.isArray(data.completed)
          ? data.completed.map((match) => ({
              ...match,
              commentaryStatus: "COMPLETED",
            }))
          : []),
      ];

      // Never use local demo records as real fixtures.
      const realMatches = allMatches.filter(
        (match) =>
          getMatchId(match) &&
          match.source !== "LOCAL_MONGODB"
      );

      setMatches(realMatches);

      // Prefer a live match, then upcoming, then completed.
      const preferredMatch =
        realMatches.find(
          (match) => match.commentaryStatus === "LIVE"
        ) ||
        realMatches.find(
          (match) => match.commentaryStatus === "UPCOMING"
        ) ||
        realMatches[0];

      setSelectedMatchId((currentId) => {
        const stillAvailable = realMatches.some(
          (match) =>
            String(getMatchId(match)) === String(currentId)
        );

        return stillAvailable
          ? currentId
          : preferredMatch
            ? String(getMatchId(preferredMatch))
            : "";
      });

      if (realMatches.length === 0) {
        setCommentary([]);
        setError("");
        setMatchError(
          "No real cricket matches are currently available from the provider. Please try again later."
        );
      }
    } catch (err) {
      console.error("Real match loading error:", err);

      setMatchError(
        err.response?.data?.message ||
          "Unable to load real cricket matches."
      );

      setMatches([]);
      setSelectedMatchId("");
      setCommentary([]);
    } finally {
      setLoadingMatches(false);
    }
  }, []);

  // Defer initial loading to avoid synchronous state updates in an effect.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadMatches();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadMatches]);

  // ======================================
  // LOAD AI COMMENTARY FOR SELECTED MATCH
  // ======================================

  const loadCommentary = useCallback(async () => {
    if (!selectedMatchId) {
      setCommentary([]);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await getAICommentary(selectedMatchId);
      const entries = extractCommentary(response);

      setCommentary(entries);

      if (entries.length === 0) {
        setError(
          "AI service did not return commentary for this match."
        );
      }
    } catch (err) {
      console.error("AI Commentary loading error:", err);

      setCommentary([]);

      setError(
        err.response?.data?.message ||
          "Unable to generate AI commentary for this match."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedMatchId]);

  // Defer commentary loading when the selected match changes.
  useEffect(() => {
    if (!selectedMatchId) return undefined;

    const timer = window.setTimeout(() => {
      loadCommentary();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [selectedMatchId, loadCommentary]);

  // ======================================
  // SELECTED MATCH
  // ======================================

  const selectedMatch = matches.find(
    (match) =>
      String(getMatchId(match)) === String(selectedMatchId)
  );

  // ======================================
  // REFRESH
  // ======================================

  const handleRefresh = async () => {
    if (refreshing || loading) return;

    setRefreshing(true);
    await loadCommentary();
  };

  const handleMatchRefresh = async () => {
    if (loadingMatches) return;

    setLoadingMatches(true);
    setRefreshing(false);

    await loadMatches();
  };

  // ======================================
  // UI
  // ======================================

  return (
    <main className="commentary-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <MessageSquare size={30} />
        </div>

        <h1>AI Cricket Commentary</h1>

        <p>
          Understand match moments with AI-generated
          cricket analysis based on available match data.
        </p>
      </section>

      {/* REAL MATCH SELECTOR */}

      <section className="commentary-match-banner">
        <div className="commentary-live-icon">
          <Radio size={24} />
        </div>

        <div>
          <span>REAL CRICKET MATCH CENTRE</span>

          <h2>
            {selectedMatch
              ? getMatchLabel(selectedMatch)
              : "No match selected"}
          </h2>

          <p>
            {selectedMatch
              ? `${selectedMatch.commentaryStatus} • ${
                  selectedMatch.format ||
                  selectedMatch.match_type ||
                  selectedMatch.league ||
                  "Cricket"
                }`
              : "Select an available provider match"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleMatchRefresh}
          disabled={loadingMatches}
        >
          <RefreshCw
            size={17}
            className={loadingMatches ? "spin" : ""}
          />

          {loadingMatches ? "Loading..." : "Refresh Matches"}
        </button>
      </section>

      {/* MATCH SELECTION */}

      {!loadingMatches && matches.length > 0 && (
        <section className="commentary-content">
          <div className="commentary-section-heading">
            <CalendarDays size={22} />
            <h2>Select Match</h2>
          </div>

          <select
            value={selectedMatchId}
            onChange={(event) =>
              setSelectedMatchId(event.target.value)
            }
            aria-label="Select cricket match"
            disabled={loading}
            style={{
              width: "100%",
              padding: "13px",
              borderRadius: "10px",
              marginBottom: "12px",
              cursor: "pointer",
            }}
          >
            {matches.map((match) => (
              <option
                key={getMatchId(match)}
                value={getMatchId(match)}
              >
                [{match.commentaryStatus}] {getMatchLabel(match)}
              </option>
            ))}
          </select>
        </section>
      )}

      {/* AI COMMENTARY */}

      <section className="commentary-content">
        <div className="commentary-section-heading">
          <Bot size={23} />
          <h2>AI Match Analysis</h2>
        </div>

        {loadingMatches ? (
          <div className="commentary-loading">
            <RefreshCw size={27} className="spin" />
            <p>Loading real cricket matches...</p>
          </div>
        ) : matchError ? (
          <div className="commentary-empty">
            <AlertCircle size={30} />
            <h3>No Real Match Available</h3>
            <p>{matchError}</p>

            <button
              type="button"
              onClick={handleMatchRefresh}
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="commentary-loading">
            <RefreshCw size={27} className="spin" />
            <p>Generating AI match commentary...</p>
          </div>
        ) : error ? (
          <div className="commentary-error">
            <AlertCircle size={22} />
            <p>{error}</p>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Try Again
            </button>
          </div>
        ) : commentary.length > 0 ? (
          <div className="commentary-list">
            {commentary.map((entry) => (
              <article
                className="commentary-result"
                key={entry.id}
              >
                <div className="commentary-entry-heading">
                  <Bot size={19} />
                  <span>AI Commentary</span>

                  {entry.time && (
                    <span className="commentary-time">
                      <Clock size={14} />
                      {formatTime(entry.time)}
                    </span>
                  )}
                </div>

                <ReactMarkdown>
                  {entry.text}
                </ReactMarkdown>
              </article>
            ))}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh Commentary"}
            </button>
          </div>
        ) : (
          <div className="commentary-empty">
            <MessageSquare size={36} />
            <h3>Commentary Unavailable</h3>
            <p>
              No AI commentary is available for this match yet.
            </p>

            <button
              type="button"
              onClick={handleRefresh}
            >
              Try Again
            </button>
          </div>
        )}
      </section>

      <p className="commentary-disclaimer">
        AI commentary is generated using available cricket
        provider data. It is not a verified live ball-by-ball
        broadcast. Commentary may be limited when live match
        information is unavailable.
      </p>
    </main>
  );
}

export default Commentary;
