
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Radio,
  RefreshCw,
  Sparkles,
  Trophy,
  Newspaper,
  Bot,
  MessageCircle,
  TrendingUp,
} from "lucide-react";

import MatchCard from "../components/MatchCard";
import LiveScore from "../components/LiveScore";
import PredictionCard from "../components/PredictionCard";
import ChatBox from "../components/ChatBox";
import AICommentary from "../components/AICommentary";
import Leaderboard from "../components/Leaderboard";

import api from "../services/api";
import { useSocket } from "../context/SocketContext";
import { getCricketMatches } from "../services/cricketService";

import "./Home.css";

const MATCH_ID = "6b2a3deaaa77c9bb11101212";

// Extract actual match object from different API response formats
const extractMatch = (responseData) => {
  let data = responseData;

  for (let i = 0; i < 4; i++) {
    if (!data || typeof data !== "object") break;

    if (data.match && typeof data.match === "object") {
      data = data.match;
      continue;
    }

    if (data.data && typeof data.data === "object") {
      data = data.data;
      continue;
    }

    break;
  }

  return data;
};

// Get Team Name from Match Schema
const getTeamName = (team) => {
  if (typeof team === "string") {
    return team;
  }

  return (
    team?.name ||
    team?.shortName ||
    team?.short_name ||
    "TBA"
  );
};

// Normalize Demo Match Status
const getDemoStatus = (status) => {
  const value = String(status || "").trim().toUpperCase();

  if (value === "LIVE") return "LIVE";

  if (value === "COMPLETED") return "COMPLETED";

  return "UPCOMING";
};

// Format Match Date
const formatMatchDate = (date) => {
  if (!date) return "Date not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date not available";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Format Innings Score
const formatScore = (inningsScore = {}) => {
  return `${inningsScore.runs ?? 0}/${inningsScore.wickets ?? 0} (${inningsScore.overs ?? 0}.${inningsScore.balls ?? 0})`;
};

// Real Match Status
const getRealMatchStatus = (status) => {
  const value = String(status || "").trim().toLowerCase();

  if (
    ["live", "in_progress", "in progress", "ongoing"].includes(value)
  ) {
    return "LIVE";
  }

  if (
    ["completed", "finished", "result", "ended", "abandoned"].includes(value)
  ) {
    return "COMPLETED";
  }

  return "UPCOMING";
};

function Home() {
  const navigate = useNavigate();

  // Existing global Socket.IO connection
  const {
    liveScore: socketLiveScore,
    joinMatch,
    leaveMatch,
  } = useSocket();

  const [match, setMatch] = useState(null);
  const [demoLoading, setDemoLoading] = useState(true);
  const [demoError, setDemoError] = useState("");

  const [realMatches, setRealMatches] = useState([]);
  const [realLoading, setRealLoading] = useState(true);
  const [realError, setRealError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const sequenceRef = useRef(0);

  // =========================================
  // LOAD DEMO MATCH + GLOBAL SOCKET
  // =========================================

  useEffect(() => {
    let isActive = true;

    const loadDemoMatch = async () => {
      try {
        setDemoLoading(true);
        setDemoError("");

        const response = await api.get(`/matches/${MATCH_ID}`);

        const initialMatch = extractMatch(response.data);

        if (
          !initialMatch ||
          !initialMatch.teamA ||
          !initialMatch.teamB
        ) {
          throw new Error(
            "Demo match details or team information are missing."
          );
        }

        if (!isActive) return;

        sequenceRef.current =
          Number(initialMatch.sequenceNumber) || 0;

        setMatch(initialMatch);

        // Join the match using the shared SocketContext connection.
        joinMatch(MATCH_ID);
      } catch (error) {
        console.error("Demo Match Error:", error);

        if (isActive) {
          setDemoError(
            error.response?.data?.message ||
              error.message ||
              "Unable to load demo match."
          );
        }
      } finally {
        if (isActive) {
          setDemoLoading(false);
        }
      }
    };

    loadDemoMatch();

    return () => {
      isActive = false;
      leaveMatch(MATCH_ID);
    };
  }, [joinMatch, leaveMatch]);

  // =========================================
  // HANDLE GLOBAL SOCKET MATCH UPDATES
  // =========================================

  useEffect(() => {
    if (
      !socketLiveScore ||
      socketLiveScore.matchId !== MATCH_ID
    ) {
      return;
    }

    const incomingSequence = Number(
      socketLiveScore.currentSequence ??
        socketLiveScore.sequenceNumber ??
        0
    );

    if (
      Number.isInteger(incomingSequence) &&
      incomingSequence > sequenceRef.current
    ) {
      sequenceRef.current = incomingSequence;
    }

    setMatch((previous) => {
      if (!previous) return previous;

      return {
        ...previous,

        score:
          socketLiveScore.score || previous.score,

        status:
          socketLiveScore.status || previous.status,

        currentInnings:
          socketLiveScore.currentInnings ??
          previous.currentInnings,

        inningsScores:
          socketLiveScore.inningsScores ||
          previous.inningsScores,

        result:
          socketLiveScore.result || previous.result,

        sequenceNumber: Math.max(
          Number(previous.sequenceNumber) || 0,
          sequenceRef.current
        ),
      };
    });
  }, [socketLiveScore]);

  // =========================================
  // LOAD REAL CRICKET MATCHES
  // =========================================

  const loadRealMatches = useCallback(async () => {
    try {
      setRealError("");

      const response = await getCricketMatches();

      if (!response?.success) {
        throw new Error(
          response?.message ||
            "Unable to fetch cricket matches."
        );
      }

      const data = response.data || {};

      const allMatches = [
        ...(Array.isArray(data.live) ? data.live : []),
        ...(Array.isArray(data.upcoming) ? data.upcoming : []),
        ...(Array.isArray(data.completed) ? data.completed : []),
      ];

      setRealMatches(allMatches);
    } catch (error) {
      console.error("Real Cricket API Error:", error);

      setRealError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load cricket matches."
      );
    } finally {
      setRealLoading(false);
      setRefreshing(false);
    }
  }, []);

  // INITIAL LOAD + AUTO REFRESH
  useEffect(() => {
    let isActive = true;

    const initializeMatches = async () => {
      if (isActive) {
        await loadRealMatches();
      }
    };

    initializeMatches();

    const interval = setInterval(() => {
      if (isActive) {
        loadRealMatches();
      }
    }, 60000);

    return () => {
      isActive = false;
      clearInterval(interval);
    };
  }, [loadRealMatches]);

  // =========================================
  // MANUAL REFRESH
  // =========================================

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await loadRealMatches();
  };

  // =========================================
  // REAL MATCH CATEGORIES
  // =========================================

  const liveMatches = realMatches.filter(
    (item) => getRealMatchStatus(item.status) === "LIVE"
  );

  const upcomingMatches = realMatches.filter(
    (item) => getRealMatchStatus(item.status) === "UPCOMING"
  );

  const completedMatches = realMatches.filter(
    (item) => getRealMatchStatus(item.status) === "COMPLETED"
  );

  // =========================================
  // DEMO MATCH DATA
  // =========================================

  const score = match?.score || {
    runs: 0,
    wickets: 0,
    overs: 0,
    balls: 0,
  };

  const inningsScores = match?.inningsScores || [];

  const firstInnings = inningsScores[0] || {};
  const secondInnings = inningsScores[1] || {};

  const currentInnings = match?.currentInnings || 1;

  const teamAName = getTeamName(match?.teamA);
  const teamBName = getTeamName(match?.teamB);

  const demoStatus = getDemoStatus(match?.status);

  const battingTeam =
    currentInnings === 2 ? teamBName : teamAName;

  const overs = `${score.overs ?? 0}.${score.balls ?? 0}`;

  const totalBalls =
    (Number(score.overs) || 0) * 6 +
    (Number(score.balls) || 0);

  const runRate =
    totalBalls > 0
      ? (
          (Number(score.runs) || 0) /
          (totalBalls / 6)
        ).toFixed(2)
      : "0.00";

  // =========================================
  // MATCH RESULT
  // =========================================

  const result = match?.result || {};

  const winnerName =
    result.winner === "TEAM_A"
      ? teamAName
      : result.winner === "TEAM_B"
        ? teamBName
        : null;

  const resultText =
    result.summary ||
    (winnerName
      ? `${winnerName} won the match.`
      : demoStatus === "COMPLETED"
        ? "Match completed."
        : "");

  // =========================================
  // MATCH CARD DATA
  // =========================================

  const displayMatch = match
    ? {
        matchType: match.matchType || "T20",
        status: demoStatus,

        teamA: {
          name: teamAName,
          score:
            inningsScores.length > 0
              ? formatScore(firstInnings)
              : "Yet to bat",
        },

        teamB: {
          name: teamBName,
          score:
            inningsScores.length > 1
              ? formatScore(secondInnings)
              : "Yet to bat",
        },

        venue: match.venue || "Demo Cricket Stadium",

        result: match.result,
      }
    : null;

  // =========================================
  // LIVE SCORE DATA
  // =========================================

  const liveScore = {
    battingTeam,

    runs: score.runs ?? 0,

    wickets: score.wickets ?? 0,

    overs,

    runRate,

    status: demoStatus,

    result: resultText,
  };

  // =========================================
  // REAL MATCH CARD
  // =========================================

  const renderRealMatch = (item, index) => {
    const status = getRealMatchStatus(item.status);

    const matchId =
      item.id || item.match_id || item._id;

    const teamA = getTeamName(item.home);
    const teamB = getTeamName(item.away);

    return (
      <article
        className="home-real-match-card"
        key={`${matchId || "real-match"}-${index}`}
      >
        <div className="home-real-match-top">
          <span className="home-match-format">
            {item.format ||
              item.match_type ||
              item.matchType ||
              "Cricket"}
          </span>

          <span
            className={`home-match-status ${status.toLowerCase()}`}
          >
            {status === "LIVE" ? (
              <Radio size={12} />
            ) : status === "COMPLETED" ? (
              <Trophy size={12} />
            ) : (
              <CalendarDays size={12} />
            )}

            {status}
          </span>
        </div>

        <div className="home-real-teams">
          <div>
            <strong>{teamA}</strong>

            {item.home_score != null && (
              <span>{item.home_score}</span>
            )}
          </div>

          <span className="home-real-vs">VS</span>

          <div>
            <strong>{teamB}</strong>

            {item.away_score != null && (
              <span>{item.away_score}</span>
            )}
          </div>
        </div>

        <div className="home-real-match-footer">
          <span>
            <Clock3 size={13} />
            {formatMatchDate(item.kickoff_utc)}
          </span>

          {matchId ? (
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/live/${encodeURIComponent(matchId)}`
                )
              }
            >
              Match Details <ArrowRight size={14} />
            </button>
          ) : (
            <span>Match ID unavailable</span>
          )}
        </div>

        {item.competition?.name && (
          <p className="home-match-competition">
            {item.competition.name}
          </p>
        )}
      </article>
    );
  };

  // =========================================
  // HOME PAGE UI
  // =========================================

  return (
    <main className="home-page home-dashboard">

      {/* HERO BANNER */}
      <section className="home-welcome-banner">
        <div className="home-welcome-content">
          <span className="home-eyebrow">
            <Sparkles size={15} />
            AI POWERED CRICKET EXPERIENCE
          </span>

          <h1>
            Welcome to <span>Krikbuzz Live</span>
          </h1>

          <p>
            Every ball. Every moment. Follow cricket action,
            explore match insights and experience AI-powered
            cricket analysis.
          </p>

          <div className="home-hero-actions">
            <button
              type="button"
              onClick={() => navigate("/matches")}
            >
              Explore Matches <ArrowRight size={17} />
            </button>

            <button
              type="button"
              className="home-secondary-button"
              onClick={() => navigate("/leaderboard")}
            >
              View Rankings
            </button>
          </div>
        </div>

        <div className="home-hero-visual">
          <div className="home-hero-ball">
            <Activity size={54} />
          </div>

          <span>THE GAME NEVER STOPS</span>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="home-stat-grid">
        <article className="home-stat-card">
          <span className="home-stat-icon live">
            <Radio size={20} />
          </span>

          <div>
            <strong>
              {realLoading ? "..." : liveMatches.length}
            </strong>
            <span>Live Matches</span>
          </div>
        </article>

        <article className="home-stat-card">
          <span className="home-stat-icon upcoming">
            <CalendarDays size={20} />
          </span>

          <div>
            <strong>
              {realLoading ? "..." : upcomingMatches.length}
            </strong>
            <span>Upcoming Matches</span>
          </div>
        </article>

        <article className="home-stat-card">
          <span className="home-stat-icon completed">
            <Trophy size={20} />
          </span>

          <div>
            <strong>
              {realLoading ? "..." : completedMatches.length}
            </strong>
            <span>Completed Matches</span>
          </div>
        </article>

        <article className="home-stat-card">
          <span className="home-stat-icon ai">
            <Sparkles size={20} />
          </span>

          <div>
            <strong>AI</strong>
            <span>Match Insights</span>
          </div>
        </article>
      </section>

      {/* MAIN DASHBOARD */}
      <div className="home-main-layout">
        <div className="home-primary-column">

          {/* LIVE MATCHES */}
          <section className="home-dashboard-section">
            <div className="home-section-heading">
              <div>
                <span className="home-section-eyebrow">
                  REAL-TIME CRICKET
                </span>

                <h2>Live Matches</h2>

                <p>
                  Matches available from the connected cricket data provider.
                </p>
              </div>

              <button
                type="button"
                className="home-refresh-button"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "home-refreshing" : ""}
                />

                Refresh
              </button>
            </div>

            {realLoading ? (
              <p className="home-info-message">
                Loading cricket matches...
              </p>
            ) : realError ? (
              <p className="home-error-message">
                {realError}
              </p>
            ) : liveMatches.length > 0 ? (
              <div className="home-real-match-grid">
                {liveMatches.map(renderRealMatch)}
              </div>
            ) : (
              <p className="home-info-message">
                No live matches are currently reported by the cricket data provider.
              </p>
            )}

            <button
              type="button"
              className="home-view-all"
              onClick={() => navigate("/matches")}
            >
              View All Matches <ArrowRight size={16} />
            </button>
          </section>

          {/* UPCOMING MATCHES */}
          <section className="home-dashboard-section">
            <div className="home-section-heading">
              <div>
                <span className="home-section-eyebrow">
                  WHAT'S NEXT?
                </span>

                <h2>Upcoming Matches</h2>

                <p>
                  Check the fixtures scheduled by the cricket provider.
                </p>
              </div>
            </div>

            {realLoading ? (
              <p className="home-info-message">
                Loading upcoming fixtures...
              </p>
            ) : upcomingMatches.length > 0 ? (
              <div className="home-real-match-grid">
                {upcomingMatches
                  .slice(0, 4)
                  .map(renderRealMatch)}
              </div>
            ) : (
              <p className="home-info-message">
                No upcoming fixtures are currently available.
              </p>
            )}
          </section>

          {/* DEMO MATCH CENTRE */}
          <section className="home-dashboard-section">
            <div className="home-section-heading">
              <div>
                <span className="home-section-eyebrow">
                  KRIKBUZZ DEMO CENTRE
                </span>

                <h2>Interactive Match Centre</h2>

                <p>
                  Explore the demo match with its existing live socket updates.
                </p>
              </div>
            </div>

            {demoLoading ? (
              <p className="home-info-message">
                Loading demo match...
              </p>
            ) : demoError || !match ? (
              <p className="home-error-message">
                {demoError || "Demo match is currently unavailable."}
              </p>
            ) : (
              <div className="home-demo-match">
                <MatchCard match={displayMatch} />

                <LiveScore match={liveScore} />
              </div>
            )}
          </section>

          {/* AI PREDICTIONS AND COMMENTARY */}
          {match && (
            <section className="home-dashboard-section">
              <div className="home-section-heading">
                <div>
                  <span className="home-section-eyebrow">
                    AI MATCH INTELLIGENCE
                  </span>

                  <h2>AI Predictions & Commentary</h2>

                  <p>
                    Explore predictions and AI-generated match insights.
                  </p>
                </div>
              </div>

              <div className="home-dashboard-grid">
                <PredictionCard
                  matchId={MATCH_ID}
                  teamA={teamAName}
                  teamB={teamBName}
                />

                <AICommentary />
              </div>
            </section>
          )}

          {/* LEADERBOARD AND CHAT */}
          <section className="home-dashboard-grid home-community-grid">
            <div className="home-dashboard-section">
              <div className="home-section-heading">
                <div>
                  <span className="home-section-eyebrow">
                    TOP FANS
                  </span>

                  <h2>Leaderboard</h2>
                </div>
              </div>

              <Leaderboard />
            </div>

            <div className="home-dashboard-section">
              <div className="home-section-heading">
                <div>
                  <span className="home-section-eyebrow">
                    FAN ZONE
                  </span>

                  <h2>Match Chat</h2>
                </div>
              </div>

              <ChatBox />
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="home-right-column">

          {/* CRICKET NEWS */}
          <section className="home-side-panel">
            <div className="home-side-panel-heading">
              <div>
                <span className="home-section-eyebrow">
                  LATEST UPDATES
                </span>

                <h2>
                  <Newspaper size={19} />
                  Cricket News
                </h2>
              </div>

              <span className="home-panel-icon">
                <TrendingUp size={18} />
              </span>
            </div>

            <div className="home-news-empty">
              <span className="home-news-icon">
                <Newspaper size={25} />
              </span>

              <h3>News Feed Coming Soon</h3>

              <p>
                Cricket news will appear here when a verified news source
                is connected.
              </p>
            </div>

            <button
              type="button"
              className="home-side-link"
              onClick={() => navigate("/commentary")}
            >
              Explore Match Commentary <ArrowUpRight size={15} />
            </button>
          </section>

          {/* AI ASSISTANT */}
          <section className="home-ai-assistant-panel">
            <div className="home-ai-panel-top">
              <span className="home-ai-icon">
                <Bot size={25} />
              </span>

              <span className="home-ai-online">
                <span /> AI READY
              </span>
            </div>

            <span className="home-section-eyebrow">
              YOUR CRICKET COMPANION
            </span>

            <h2>Ask Krikbuzz AI</h2>

            <p>
              Get match insights, understand cricket statistics and explore
              AI-powered cricket analysis.
            </p>

            <button
              type="button"
              className="home-ai-assistant-button"
              onClick={() => navigate("/ai-assistant")}
            >
              Open AI Assistant <ArrowRight size={16} />
            </button>
          </section>

          {/* QUICK LINKS */}
          <section className="home-side-panel home-quick-panel">
            <div className="home-side-panel-heading">
              <div>
                <span className="home-section-eyebrow">
                  QUICK ACCESS
                </span>

                <h2>Explore Krikbuzz</h2>
              </div>
            </div>

            <button
              type="button"
              className="home-quick-link"
              onClick={() => navigate("/matches")}
            >
              <span><Radio size={17} /></span>
              <span>All Matches</span>
              <ArrowUpRight size={15} />
            </button>

            <button
              type="button"
              className="home-quick-link"
              onClick={() => navigate("/rankings")}
            >
              <span><Trophy size={17} /></span>
              <span>Team Rankings</span>
              <ArrowUpRight size={15} />
            </button>

            <button
              type="button"
              className="home-quick-link"
              onClick={() => navigate("/community")}
            >
              <span><MessageCircle size={17} /></span>
              <span>Fan Community</span>
              <ArrowUpRight size={15} />
            </button>
          </section>
        </aside>
      </div>
    </main>
  );
}

export default Home;
