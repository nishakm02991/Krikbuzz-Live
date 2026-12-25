
import { useCallback, useEffect, useRef, useState } from "react";

import {
  Activity,
  LogOut,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  Square,
  Trophy,
  Radio,
  Bell,
  LayoutDashboard,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Video,
  MessageSquare,
  Plus,
  Trash2,
  Save,
  ExternalLink,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { getCricketMatches } from "../services/cricketService";

import {
  getMatchMedia,
  updateMatchMedia,
} from "../services/matchMediaService";

import "./AdminDashboard.css";

// =========================================
// DEMO SIMULATOR MATCH
// =========================================

const MATCH_ID = "6b2a35818337240d1f5b6987";

// =========================================
// HELPER FUNCTIONS
// =========================================

const formatMatchDate = (date) => {
  if (!date) return "Date not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date not available";
  }

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getTeamName = (team, fallback) => {
  if (typeof team === "string") return team;

  return (
    team?.name ||
    team?.short_name ||
    team?.shortName ||
    fallback
  );
};

const getLeagueName = (league) => {
  if (typeof league === "string") return league;

  return league?.name || "Cricket Match";
};

const getMatchTeams = (match) => ({
  home:
    match?.home ||
    match?.home_team ||
    match?.teams?.teamA ||
    null,

  away:
    match?.away ||
    match?.away_team ||
    match?.teams?.teamB ||
    null,
});

const getMatchId = (match) =>
  String(
    match?.id ||
    match?.match_id ||
    match?._id ||
    ""
  );

const getMatchStatus = (match) => {
  const rawStatus =
    typeof match?.status === "object"
      ? match.status?.name || match.status?.status
      : match?.status;

  return String(rawStatus || "scheduled")
    .trim()
    .toUpperCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");
};

const formatTeamScore = (score) => {
  if (score === null || score === undefined) {
    return "Score unavailable";
  }

  if (
    typeof score === "string" ||
    typeof score === "number"
  ) {
    return String(score);
  }

  if (typeof score === "object") {
    if (score.runs !== undefined) {
      const wickets =
        score.wickets !== undefined
          ? `/${score.wickets}`
          : "";

      const overs =
        score.overs !== undefined
          ? ` (${score.overs} overs)`
          : "";

      return `${score.runs}${wickets}${overs}`;
    }

    return "Score unavailable";
  }

  return "Score unavailable";
};

const removeDuplicateMatches = (matches) => {
  const uniqueMatches = new Map();

  matches.forEach((match, index) => {
    const key =
      getMatchId(match) ||
      `${getTeamName(
        getMatchTeams(match).home,
        "A"
      )}-${getTeamName(
        getMatchTeams(match).away,
        "B"
      )}-${match.kickoff_utc || match.date || index}`;

    if (!uniqueMatches.has(key)) {
      uniqueMatches.set(key, match);
    }
  });

  return Array.from(uniqueMatches.values());
};

// =========================================
// MATCH CARD
// =========================================

function CricketMatchCard({ match }) {
  const { home, away } = getMatchTeams(match);

  const homeTeam = getTeamName(home, "Team A");
  const awayTeam = getTeamName(away, "Team B");

  const homeScore = formatTeamScore(
    match?.score?.home ??
    match?.scores?.home ??
    home?.score
  );

  const awayScore = formatTeamScore(
    match?.score?.away ??
    match?.scores?.away ??
    away?.score
  );

  const status = getMatchStatus(match)
    .replaceAll("_", " ");

  const homeLogo =
    home?.logo_url || home?.logo || home?.image;

  const awayLogo =
    away?.logo_url || away?.logo || away?.image;

  return (
    <article className="real-match-card">
      <div className="real-match-top">
        <span className="real-match-league">
          {getLeagueName(match.league)}
        </span>

        <span
          className={`real-match-status ${status
            .toLowerCase()
            .replaceAll(" ", "-")}`}
        >
          {status}
        </span>
      </div>

      <div className="real-match-teams">
        <div className="real-match-team">
          {homeLogo && (
            <img
              src={homeLogo}
              alt={homeTeam}
              className="real-team-logo"
            />
          )}

          <strong>{homeTeam}</strong>
          <span>{homeScore}</span>
        </div>

        <span className="real-match-vs">VS</span>

        <div className="real-match-team">
          {awayLogo && (
            <img
              src={awayLogo}
              alt={awayTeam}
              className="real-team-logo"
            />
          )}

          <strong>{awayTeam}</strong>
          <span>{awayScore}</span>
        </div>
      </div>

      <div className="real-match-footer">
        <span>
          <CalendarDays size={14} />

          {formatMatchDate(
            match.kickoff_utc ||
            match.startTime ||
            match.date
          )}
        </span>

        <span>
          {match.match_type || match.format || "Cricket"}
        </span>
      </div>
    </article>
  );
}

// =========================================
// MATCH SECTION
// =========================================

function CricketMatchSection({
  title,
  icon: Icon,
  matches,
  emptyMessage,
}) {
  return (
    <section className="real-match-section">
      <div className="real-section-heading">
        <div>
          <Icon size={21} />
          <h3>{title}</h3>
        </div>

        <span className="real-match-count">
          {matches.length}
        </span>
      </div>

      {matches.length > 0 ? (
        <div className="real-match-grid">
          {matches.map((match, index) => (
            <CricketMatchCard
              key={getMatchId(match) || index}
              match={match}
            />
          ))}
        </div>
      ) : (
        <div className="real-match-empty">
          {emptyMessage}
        </div>
      )}
    </section>
  );
}

// =========================================
// ADMIN DASHBOARD
// =========================================

function AdminDashboard() {
  const { user, logout } = useAuth();

  // -----------------------------------------
  // GENERAL STATES
  // -----------------------------------------

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [simulationStatus, setSimulationStatus] =
    useState("STOPPED");

  const [match, setMatch] = useState(null);

  // -----------------------------------------
  // CRICKET MATCH STATES
  // -----------------------------------------

  const [cricketLoading, setCricketLoading] =
    useState(true);

  const [cricketError, setCricketError] =
    useState("");

  const [cricketMatches, setCricketMatches] =
    useState({
      live: [],
      upcoming: [],
      scheduled: [],
      completed: [],
    });

  // -----------------------------------------
  // MEDIA MANAGEMENT STATES
  // -----------------------------------------

  const [selectedMediaMatchId, setSelectedMediaMatchId] =
    useState("");

  const [mediaLoading, setMediaLoading] =
    useState(false);

  const [mediaSaving, setMediaSaving] =
    useState(false);

  const [mediaMessage, setMediaMessage] =
    useState("");

  const [mediaError, setMediaError] =
    useState("");

  const [liveVideoUrl, setLiveVideoUrl] =
    useState("");

  const [liveSourceName, setLiveSourceName] =
    useState("");

  const [commentaryUrl, setCommentaryUrl] =
    useState("");

  const [commentarySourceName, setCommentarySourceName] =
    useState("");

  const [highlights, setHighlights] =
    useState([]);

  const [highlightTitle, setHighlightTitle] =
    useState("");

  const [highlightUrl, setHighlightUrl] =
    useState("");

  const [highlightSource, setHighlightSource] =
    useState("");

  // -----------------------------------------
  // REQUEST REFS
  // -----------------------------------------

  const matchRequestRef = useRef(false);
  const statusRequestRef = useRef(false);
  const cricketRequestRef = useRef(false);

  // =========================================
  // LOAD DEMO MATCH
  // =========================================

  const loadMatch = useCallback(async () => {
    if (matchRequestRef.current) return;

    matchRequestRef.current = true;

    try {
      const { data } = await api.get(
        `/matches/${MATCH_ID}`
      );

      if (data.success && data.match) {
        setMatch(data.match);
      }
    } catch (error) {
      console.error("Admin Match Error:", error);
    } finally {
      matchRequestRef.current = false;
    }
  }, []);

  // =========================================
  // LOAD SIMULATOR STATUS
  // =========================================

  const loadSimulationStatus = useCallback(async () => {
    if (statusRequestRef.current) return;

    statusRequestRef.current = true;

    try {
      const { data } = await api.get(
        `/simulator/${MATCH_ID}/status`
      );

      if (data.success && data.simulation) {
        setSimulationStatus(data.simulation.status);
      }
    } catch (error) {
      console.error(
        "Simulation Status Error:",
        error
      );
    } finally {
      statusRequestRef.current = false;
    }
  }, []);

  // =========================================
  // LOAD REAL CRICKET MATCHES
  // =========================================

  const loadCricketMatches = useCallback(async () => {
    if (cricketRequestRef.current) return;

    cricketRequestRef.current = true;

    setCricketLoading(true);
    setCricketError("");

    try {
      const response = await getCricketMatches();

      if (!response?.success) {
        throw new Error(
          response?.message ||
          "Unable to fetch cricket matches."
        );
      }

      const payload =
        response?.data?.data ??
        response?.data ??
        {};

      const liveMatches = Array.isArray(payload.live)
        ? payload.live
        : [];

      const upcomingSource = Array.isArray(
        payload.upcoming
      )
        ? payload.upcoming
        : [];

      const scheduledSource = Array.isArray(
        payload.scheduled
      )
        ? payload.scheduled
        : [];

      const completedMatches = Array.isArray(
        payload.completed
      )
        ? payload.completed
        : [];

      const allFutureMatches = removeDuplicateMatches([
        ...upcomingSource,
        ...scheduledSource,
      ]);

      const upcomingMatches = allFutureMatches.filter(
        (item) => getMatchStatus(item) === "UPCOMING"
      );

      const scheduledMatches = allFutureMatches.filter(
        (item) => getMatchStatus(item) === "SCHEDULED"
      );

      setCricketMatches({
        live: removeDuplicateMatches(liveMatches),

        upcoming: removeDuplicateMatches(
          upcomingMatches
        ),

        scheduled: removeDuplicateMatches(
          scheduledMatches
        ),

        completed: removeDuplicateMatches(
          completedMatches
        ),
      });
    } catch (error) {
      console.error(
        "Real Cricket API Error:",
        error
      );

      setCricketError(
        error.response?.data?.message ||
        error.message ||
        "Unable to load real cricket matches."
      );
    } finally {
      cricketRequestRef.current = false;
      setCricketLoading(false);
    }
  }, []);

  // =========================================
  // ALL MATCHES FOR MEDIA SELECT
  // =========================================

  const allMediaMatches = [
    ...cricketMatches.live,
    ...cricketMatches.upcoming,
    ...cricketMatches.scheduled,
    ...cricketMatches.completed,
  ];

  const uniqueMediaMatches = removeDuplicateMatches(
    allMediaMatches
  ).filter((item) => getMatchId(item));

  const selectedMediaMatch = uniqueMediaMatches.find(
    (item) =>
      getMatchId(item) === selectedMediaMatchId
  );

  // =========================================
  // LOAD SELECTED MATCH MEDIA
  // =========================================

  const loadSelectedMedia = useCallback(
    async (matchId) => {
      if (!matchId) return;

      setMediaLoading(true);
      setMediaError("");
      setMediaMessage("");

      try {
        const response = await getMatchMedia(matchId);

        // Supports Axios response and service-returned data.
        const media =
          response?.data?.data ??
          response?.data ??
          response ??
          {};

        setLiveVideoUrl(
          media.liveStream?.videoUrl || ""
        );

        setLiveSourceName(
          media.liveStream?.sourceName || ""
        );

        setCommentaryUrl(
          media.commentary?.commentaryUrl || ""
        );

        setCommentarySourceName(
          media.commentary?.sourceName || ""
        );

        setHighlights(
          Array.isArray(media.highlights)
            ? media.highlights.map((item) => ({
                title: item.title || "",
                videoUrl: item.videoUrl || "",
                sourceName: item.sourceName || "",
                publishedAt:
                  item.publishedAt || null,
              }))
            : []
        );
      } catch (error) {
        console.error(
          "Load Match Media Error:",
          error
        );

        setMediaError(
          error.response?.data?.message ||
          error.message ||
          "Unable to load match media."
        );
      } finally {
        setMediaLoading(false);
      }
    },
    []
  );

  // =========================================
  // SELECT FIRST AVAILABLE MATCH
  // =========================================

  useEffect(() => {
    if (
      !selectedMediaMatchId &&
      uniqueMediaMatches.length > 0
    ) {
      setSelectedMediaMatchId(
        getMatchId(uniqueMediaMatches[0])
      );
    }
  }, [
    selectedMediaMatchId,
    uniqueMediaMatches,
  ]);

  // =========================================
  // LOAD MEDIA WHEN MATCH CHANGES
  // =========================================

  useEffect(() => {
    if (selectedMediaMatchId) {
      loadSelectedMedia(selectedMediaMatchId);
    }
  }, [
    selectedMediaMatchId,
    loadSelectedMedia,
  ]);

  // =========================================
  // ADD HIGHLIGHT
  // =========================================

  const addHighlight = () => {
    setMediaError("");
    setMediaMessage("");

    if (
      !highlightTitle.trim() ||
      !highlightUrl.trim() ||
      !highlightSource.trim()
    ) {
      setMediaError(
        "Please enter highlight title, YouTube URL and source name."
      );

      return;
    }

    if (highlights.length >= 20) {
      setMediaError(
        "Maximum 20 highlights are allowed."
      );

      return;
    }

    setHighlights((previous) => [
      ...previous,
      {
        title: highlightTitle.trim(),
        videoUrl: highlightUrl.trim(),
        sourceName: highlightSource.trim(),
      },
    ]);

    setHighlightTitle("");
    setHighlightUrl("");
    setHighlightSource("");
  };

  // =========================================
  // REMOVE HIGHLIGHT
  // =========================================

  const removeHighlight = (index) => {
    setHighlights((previous) =>
      previous.filter(
        (_, itemIndex) => itemIndex !== index
      )
    );

    setMediaMessage("");
    setMediaError("");
  };

  // =========================================
  // SAVE OFFICIAL MATCH MEDIA
  // =========================================

  const handleSaveMedia = async (event) => {
    event.preventDefault();

    if (
      !selectedMediaMatchId ||
      mediaSaving ||
      mediaLoading
    ) {
      return;
    }

    setMediaSaving(true);
    setMediaError("");
    setMediaMessage("");

    const { home, away } = getMatchTeams(
      selectedMediaMatch
    );

    const payload = {
      homeTeam: getTeamName(home, "Team A"),

      awayTeam: getTeamName(away, "Team B"),

      liveStream: {
        videoUrl: liveVideoUrl.trim(),
        sourceName: liveSourceName.trim(),
      },

      commentary: {
        commentaryUrl: commentaryUrl.trim(),
        sourceName: commentarySourceName.trim(),
      },

      highlights: highlights.map((item) => ({
        title: item.title.trim(),
        videoUrl: item.videoUrl.trim(),
        sourceName: item.sourceName.trim(),
      })),
    };

    try {
      const response = await updateMatchMedia(
        selectedMediaMatchId,
        payload
      );

      if (!response?.success) {
        throw new Error(
          response?.message ||
          "Unable to save match media."
        );
      }

      setMediaMessage(
        response.message ||
        "Official match media saved successfully."
      );

      await loadSelectedMedia(
        selectedMediaMatchId
      );
    } catch (error) {
      console.error(
        "Save Match Media Error:",
        error
      );

      setMediaError(
        error.response?.data?.message ||
        error.message ||
        "Unable to save match media."
      );
    } finally {
      setMediaSaving(false);
    }
  };

  // =========================================
  // POLLING - DEMO MATCH AND SIMULATOR
  // =========================================

  useEffect(() => {
    let isActive = true;

    const initialTimer = setTimeout(() => {
      if (!isActive) return;

      loadMatch();
      loadSimulationStatus();
    }, 0);

    const matchInterval = setInterval(() => {
      if (isActive) {
        loadMatch();
      }
    }, 15000);

    const statusInterval = setInterval(() => {
      if (isActive) {
        loadSimulationStatus();
      }
    }, 5000);

    return () => {
      isActive = false;

      clearTimeout(initialTimer);
      clearInterval(matchInterval);
      clearInterval(statusInterval);
    };
  }, [
    loadMatch,
    loadSimulationStatus,
  ]);

  // =========================================
  // POLLING - REAL CRICKET MATCHES
  // =========================================

  useEffect(() => {
    let isActive = true;

    const initialTimer = setTimeout(() => {
      if (isActive) {
        loadCricketMatches();
      }
    }, 0);

    const interval = setInterval(() => {
      if (isActive) {
        loadCricketMatches();
      }
    }, 60000);

    return () => {
      isActive = false;

      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [loadCricketMatches]);

  // =========================================
  // SIMULATOR CONTROLS
  // =========================================

  const handleSimulator = async (action) => {
    if (loading) return;

    try {
      setLoading(true);
      setMessage("");

      const { data } = await api.post(
        `/simulator/${MATCH_ID}/${action}`
      );

      if (!data.success) {
        throw new Error(
          data.message ||
          "Simulator request failed."
        );
      }

      setMessage(
        data.message ||
        "Simulator updated successfully."
      );
    } catch (error) {
      console.error(
        "Simulator Error:",
        error
      );

      setMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to update simulator."
      );
    } finally {
      await Promise.all([
        loadMatch(),
        loadSimulationStatus(),
      ]);

      setLoading(false);
    }
  };

  // =========================================
  // SIMULATOR DATA
  // =========================================

  const score = match?.score || {
    runs: 0,
    wickets: 0,
    overs: 0,
    balls: 0,
  };

  const inningsScores =
    match?.inningsScores || [];

  const firstInnings =
    inningsScores[0] || {};

  const secondInnings =
    inningsScores[1] || {};

  const teamAName =
    match?.teams?.teamA?.name ||
    match?.teamA?.name ||
    "Team A";

  const teamBName =
    match?.teams?.teamB?.name ||
    match?.teamB?.name ||
    "Team B";

  const formatScore = (item) =>
    `${item.runs || 0}/${item.wickets || 0} (${item.overs || 0}.${item.balls || 0})`;

  const isRunning =
    simulationStatus === "RUNNING";

  const isPaused =
    simulationStatus === "PAUSED";

  const canStart =
    !loading && !isRunning && !isPaused;

  const canPause =
    !loading && isRunning;

  const canResume =
    !loading && isPaused;

  const canStop =
    !loading && (isRunning || isPaused);

  // =========================================
  // UI
  // =========================================

  return (
    <main className="admin-dashboard">

      {/* =====================================
          HEADER
      ====================================== */}

      <header className="admin-header">
        <div className="admin-brand">
          <Activity size={30} />
          <span>Krikbuzz Live</span>
        </div>

        <div className="admin-user">
          <ShieldCheck size={20} />

          <span>
            {user?.name || "Admin"}
          </span>

          <button
            type="button"
            onClick={logout}
            className="admin-logout"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <section className="admin-content">

        {/* =====================================
            WELCOME
        ====================================== */}

        <div className="admin-welcome">
          <div>
            <p className="admin-eyebrow">
              ADMINISTRATION
            </p>

            <h1>Admin Dashboard</h1>

            <p>
              Welcome, {user?.name || "Admin"}!
            </p>
          </div>

          <ShieldCheck size={48} />
        </div>

        {/* =====================================
            DASHBOARD OVERVIEW
        ====================================== */}

        <div className="admin-section-heading">
          <LayoutDashboard size={22} />
          <h2>Dashboard Overview</h2>
        </div>

        <div className="admin-stats">

          <article className="admin-stat-card">
            <Radio size={25} />

            <h3>Real Live Matches</h3>

            <p>{cricketMatches.live.length}</p>

            <span>From cricket data API</span>
          </article>

          <article className="admin-stat-card">
            <Trophy size={25} />

            <h3>Upcoming Matches</h3>

            <p>{cricketMatches.upcoming.length}</p>

            <span>Upcoming status</span>
          </article>

          <article className="admin-stat-card">
            <CalendarDays size={25} />

            <h3>Scheduled Matches</h3>

            <p>{cricketMatches.scheduled.length}</p>

            <span>Scheduled status</span>
          </article>

          <article className="admin-stat-card">
            <Bell size={25} />

            <h3>Completed Matches</h3>

            <p>{cricketMatches.completed.length}</p>

            <span>Finished matches</span>
          </article>

        </div>

        {/* =====================================
            REAL CRICKET MATCH CENTER
        ====================================== */}

        <section className="real-cricket-center">

          <div className="real-cricket-header">
            <div>
              <p className="admin-eyebrow">
                WORLD CRICKET
              </p>

              <h2>
                Real Cricket Match Center
              </h2>

              <p>
                Live, upcoming, scheduled and completed matches from the cricket API.
              </p>
            </div>

            <button
              type="button"
              className="real-refresh-button"
              onClick={loadCricketMatches}
              disabled={cricketLoading}
              aria-label="Refresh cricket matches"
            >
              <RefreshCw
                size={17}
                className={
                  cricketLoading
                    ? "refresh-spinning"
                    : ""
                }
              />

              {cricketLoading
                ? "Refreshing..."
                : "Refresh"}
            </button>
          </div>

          {cricketLoading && (
            <div className="real-match-empty">
              Updating cricket matches... Existing match cards are still visible.
            </div>
          )}

          {cricketError && (
            <div
              className="real-match-error"
              role="alert"
            >
              {cricketError}

              <button
                type="button"
                onClick={loadCricketMatches}
              >
                Try Again
              </button>
            </div>
          )}

          {!cricketError && (
            <>
              <CricketMatchSection
                title="Live Matches"
                icon={Radio}
                matches={cricketMatches.live}
                emptyMessage="No live matches available right now."
              />

              <CricketMatchSection
                title="Upcoming Matches"
                icon={Clock3}
                matches={cricketMatches.upcoming}
                emptyMessage="No matches with UPCOMING status are available right now."
              />

              <CricketMatchSection
                title="Scheduled Matches"
                icon={CalendarDays}
                matches={cricketMatches.scheduled}
                emptyMessage="No matches with SCHEDULED status are available right now."
              />

              <CricketMatchSection
                title="Completed Matches"
                icon={CheckCircle2}
                matches={cricketMatches.completed}
                emptyMessage="No completed matches available."
              />
            </>
          )}

        </section>

        {/* =====================================
            OFFICIAL MATCH MEDIA MANAGEMENT
        ====================================== */}

        <section className="official-media-section">

          <div className="official-media-heading">
            <div>
              <p className="admin-eyebrow">
                CONTENT MANAGEMENT
              </p>

              <h2>
                <Video size={24} />
                Official Match Media Management
              </h2>

              <p>
                Add authorized live video, commentary source and match highlights.
              </p>
            </div>

            <span className="official-media-admin-label">
              <ShieldCheck size={16} />
              ADMIN ONLY
            </span>
          </div>

          <form
            className="official-media-form"
            onSubmit={handleSaveMedia}
          >

            {/* SELECT MATCH */}

            <div className="official-media-field">
              <label htmlFor="media-match-select">
                Select Cricket Match
              </label>

              <select
                id="media-match-select"
                value={selectedMediaMatchId}
                onChange={(event) => {
                  setSelectedMediaMatchId(
                    event.target.value
                  );

                  setMediaMessage("");
                  setMediaError("");
                }}
                required
              >
                <option value="">
                  Select a match
                </option>

                {uniqueMediaMatches.map((item) => {
                  const id = getMatchId(item);

                  const { home, away } =
                    getMatchTeams(item);

                  return (
                    <option
                      key={id}
                      value={id}
                    >
                      {getTeamName(home, "Team A")} vs{" "}
                      {getTeamName(away, "Team B")} (
                      {getMatchStatus(item).replaceAll(
                        "_",
                        " "
                      )}
                      )
                    </option>
                  );
                })}
              </select>

              {uniqueMediaMatches.length === 0 && (
                <small>
                  No external API matches are available to select right now.
                </small>
              )}
            </div>

            {selectedMediaMatch && (
              <div className="official-media-selected-match">
                <strong>
                  {getTeamName(
                    getMatchTeams(
                      selectedMediaMatch
                    ).home,
                    "Team A"
                  )}{" "}
                  vs{" "}
                  {getTeamName(
                    getMatchTeams(
                      selectedMediaMatch
                    ).away,
                    "Team B"
                  )}
                </strong>

                <span>
                  {getLeagueName(
                    selectedMediaMatch.league
                  )}{" "}
                  ·{" "}
                  {getMatchStatus(
                    selectedMediaMatch
                  ).replaceAll("_", " ")}
                </span>
              </div>
            )}

            {mediaLoading && (
              <div className="official-media-notice">
                Loading saved media details...
              </div>
            )}

            {/* =================================
                LIVE VIDEO
            ================================== */}

            <div className="official-media-subsection">
              <h3>
                <Video size={19} />
                Official Live Video
              </h3>

              <div className="official-media-field">
                <label htmlFor="live-video-url">
                  YouTube Live / Video URL
                </label>

                <input
                  id="live-video-url"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={liveVideoUrl}
                  onChange={(event) =>
                    setLiveVideoUrl(event.target.value)
                  }
                />
              </div>

              <div className="official-media-field">
                <label htmlFor="live-source-name">
                  Official Broadcaster / Source Name
                </label>

                <input
                  id="live-source-name"
                  type="text"
                  maxLength={100}
                  placeholder="Example: Official Cricket Channel"
                  value={liveSourceName}
                  onChange={(event) =>
                    setLiveSourceName(event.target.value)
                  }
                />
              </div>
            </div>

            {/* =================================
                COMMENTARY
            ================================== */}

            <div className="official-media-subsection">
              <h3>
                <MessageSquare size={19} />
                Commentary Source
              </h3>

              <div className="official-media-field">
                <label htmlFor="commentary-url">
                  Official Commentary URL
                </label>

                <input
                  id="commentary-url"
                  type="url"
                  placeholder="https://official-source.com/commentary"
                  value={commentaryUrl}
                  onChange={(event) =>
                    setCommentaryUrl(event.target.value)
                  }
                />
              </div>

              <div className="official-media-field">
                <label htmlFor="commentary-source-name">
                  Commentary Source Name
                </label>

                <input
                  id="commentary-source-name"
                  type="text"
                  maxLength={100}
                  placeholder="Example: Official Match Commentary"
                  value={commentarySourceName}
                  onChange={(event) =>
                    setCommentarySourceName(
                      event.target.value
                    )
                  }
                />
              </div>
            </div>

            {/* =================================
                HIGHLIGHTS
            ================================== */}

            <div className="official-media-subsection">
              <h3>
                <Trophy size={19} />
                Official Match Highlights
              </h3>

              <div className="official-highlight-editor">

                <div className="official-media-field">
                  <label htmlFor="highlight-title">
                    Highlight Title
                  </label>

                  <input
                    id="highlight-title"
                    type="text"
                    maxLength={120}
                    placeholder="Example: Match Winning Six"
                    value={highlightTitle}
                    onChange={(event) =>
                      setHighlightTitle(
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="official-media-field">
                  <label htmlFor="highlight-url">
                    YouTube Highlight URL
                  </label>

                  <input
                    id="highlight-url"
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={highlightUrl}
                    onChange={(event) =>
                      setHighlightUrl(
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="official-media-field">
                  <label htmlFor="highlight-source">
                    Official Source Name
                  </label>

                  <input
                    id="highlight-source"
                    type="text"
                    maxLength={100}
                    placeholder="Example: Official Cricket Channel"
                    value={highlightSource}
                    onChange={(event) =>
                      setHighlightSource(
                        event.target.value
                      )
                    }
                  />
                </div>

                <button
                  type="button"
                  className="official-add-highlight"
                  onClick={addHighlight}
                  disabled={highlights.length >= 20}
                >
                  <Plus size={17} />
                  Add Highlight
                </button>

              </div>

              {highlights.length > 0 ? (
                <div className="official-highlight-list">

                  {highlights.map((item, index) => (
                    <div
                      className="official-highlight-item"
                      key={`${item.videoUrl}-${index}`}
                    >
                      <div>
                        <strong>
                          {index + 1}. {item.title}
                        </strong>

                        <span>
                          {item.sourceName}
                        </span>

                        <a
                          href={item.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open video
                          <ExternalLink size={13} />
                        </a>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeHighlight(index)
                        }
                        aria-label={`Remove ${item.title}`}
                        title="Remove highlight"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}

                </div>
              ) : (
                <div className="official-media-notice">
                  No highlights added for this match yet.
                </div>
              )}
            </div>

            {/* =================================
                MEDIA STATUS
            ================================== */}

            {mediaError && (
              <div
                className="official-media-error"
                role="alert"
              >
                {mediaError}
              </div>
            )}

            {mediaMessage && (
              <div
                className="official-media-success"
                role="status"
              >
                {mediaMessage}
              </div>
            )}

            {/* =================================
                SAVE MEDIA
            ================================== */}

            <button
              type="submit"
              className="official-save-media"
              disabled={
                mediaSaving ||
                mediaLoading ||
                !selectedMediaMatchId
              }
            >
              <Save size={18} />

              {mediaSaving
                ? "Saving Media..."
                : "Save Match Media"}
            </button>

            <p className="official-media-footnote">
              Only authorized and official sources should be added.
              Live video and highlights currently accept HTTPS YouTube URLs.
              Commentary is stored as a source link; ball-by-ball commentary
              requires data from an authorized commentary provider.
            </p>

          </form>
        </section>

        {/* =====================================
            EXISTING DEMO SIMULATOR
        ====================================== */}

        <section className="simulator-card">

          <div className="simulator-heading">
            <div>
              <p className="admin-eyebrow">
                DEMO MATCH CONTROL
              </p>

              <h2>
                Automatic Ball Simulator
              </h2>

              <p>
                Automatically generate demo cricket balls every 3 seconds.
              </p>
            </div>

            <span
              className={`simulator-status ${simulationStatus.toLowerCase()}`}
            >
              {simulationStatus.replace("_", " ")}
            </span>
          </div>

          {/* SIMULATOR MATCH */}

          <div className="simulator-match">
            <Activity size={23} />

            <div>
              <strong>
                {teamAName} vs {teamBName}
              </strong>

              <span>
                {match?.venue ||
                  "Demo Cricket Stadium"}
              </span>
            </div>
          </div>

          {/* CURRENT MATCH STATS */}

          <div className="admin-stats">

            <article className="admin-stat-card">
              <h3>Current Innings</h3>

              <p>
                {match?.currentInnings || 1}
              </p>

              <span>
                Current Innings Number
              </span>
            </article>

            <article className="admin-stat-card">
              <h3>Current Score</h3>

              <p>
                {score.runs}/{score.wickets}
              </p>

              <span>
                Overs: {score.overs}.{score.balls}
              </span>
            </article>

            <article className="admin-stat-card">
              <h3>Target</h3>

              <p>
                {firstInnings.completed
                  ? (firstInnings.runs || 0) + 1
                  : "Not Set"}
              </p>

              <span>
                Second Innings Target
              </span>
            </article>

          </div>

          {/* INNINGS STATS */}

          <div className="admin-stats">

            <article className="admin-stat-card">
              <h3>
                1st Innings - {teamAName}
              </h3>

              <p>
                {formatScore(firstInnings)}
              </p>

              <span>
                {firstInnings.completed
                  ? "Completed"
                  : "In progress"}
              </span>
            </article>

            <article className="admin-stat-card">
              <h3>
                2nd Innings - {teamBName}
              </h3>

              <p>
                {formatScore(secondInnings)}
              </p>

              <span>
                {secondInnings.completed
                  ? "Completed"
                  : "Not completed"}
              </span>
            </article>

          </div>

          {/* SIMULATOR BUTTONS */}

          <div className="simulator-actions">

            <button
              type="button"
              onClick={() =>
                handleSimulator("start")
              }
              disabled={!canStart}
            >
              <Play size={17} />
              Start
            </button>

            <button
              type="button"
              onClick={() =>
                handleSimulator("pause")
              }
              disabled={!canPause}
            >
              <Pause size={17} />
              Pause
            </button>

            <button
              type="button"
              onClick={() =>
                handleSimulator("resume")
              }
              disabled={!canResume}
            >
              <RotateCcw size={17} />
              Resume
            </button>

            <button
              type="button"
              onClick={() =>
                handleSimulator("stop")
              }
              disabled={!canStop}
            >
              <Square size={17} />
              Stop
            </button>

          </div>

          {loading && (
            <p>
              Processing simulator request...
            </p>
          )}

          {message && (
            <p
              className="simulator-message"
              role="status"
            >
              {message}
            </p>
          )}

          {match?.status === "COMPLETED" && (
            <p className="simulator-message">
              This demo match is completed. Select a scheduled demo match to start a new simulation.
            </p>
          )}

        </section>

      </section>
    </main>
  );
}

export default AdminDashboard;
