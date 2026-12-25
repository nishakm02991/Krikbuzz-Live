
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Radio,
  RefreshCw,
  Search,
  Trophy,
  X,
  Globe,
  Flag,
  Info,
} from "lucide-react";

import MatchCard from "../components/MatchCard";
import api from "../services/api";

import {
  getCricketMatches,
  getIndiaCricketMatches,
  getIndiaVenuesMatches,
} from "../services/cricketService";

import "./Matches.css";

const FILTERS = ["ALL", "LIVE", "UPCOMING", "COMPLETED"];

/* =========================================
   HELPER FUNCTIONS
========================================= */

const getTeamName = (team) => {
  if (typeof team === "string") {
    return team;
  }

  return (
    team?.name ||
    team?.short_name ||
    team?.shortName ||
    "TBA"
  );
};

const getStatus = (status) => {
  const value = String(status || "").trim().toLowerCase();

  if (
    [
      "live",
      "in_progress",
      "in progress",
      "ongoing",
      "1st innings",
      "2nd innings",
    ].includes(value)
  ) {
    return "LIVE";
  }

  if (
    [
      "completed",
      "finished",
      "result",
      "ended",
      "abandoned",
    ].includes(value)
  ) {
    return "COMPLETED";
  }

  return "UPCOMING";
};

const formatScore = (score) => {
  if (score == null) {
    return "Score unavailable";
  }

  if (
    typeof score === "string" ||
    typeof score === "number"
  ) {
    return String(score);
  }

  if (
    typeof score === "object" &&
    score.runs != null
  ) {
    return `${score.runs}/${score.wickets || 0} (${score.overs || 0}.${score.balls || 0})`;
  }

  return "Score unavailable";
};

const getDemoScore = (score) => {
  if (!score || score.runs == null) {
    return "Yet to bat";
  }

  return formatScore(score);
};

/* =========================================
   GET VENUE DETAILS
========================================= */

const getVenueDetails = (match) => {
  const venueObject =
    typeof match?.venue === "object"
      ? match.venue
      : null;

  const location = match?.location || {};

  const venue =
    (typeof match?.venue === "string"
      ? match.venue
      : venueObject?.name || venueObject?.venue_name) ||
    match?.venue_name ||
    match?.stadium ||
    match?.ground ||
    "";

  const city =
    match?.city ||
    match?.venue_city ||
    venueObject?.city ||
    location?.city ||
    "";

  const country =
    match?.country ||
    match?.venue_country ||
    venueObject?.country ||
    location?.country ||
    "";

  return {
    venue: venue || "Venue not available",
    city,
    country,
  };
};

/* =========================================
   NORMALIZE LOCAL DEMO MATCH
========================================= */

const normalizeDemoMatch = (match) => {
  const innings = match.inningsScores || [];

  const first = innings[0] || {};
  const second = innings[1] || {};

  const venueDetails = getVenueDetails(match);

  return {
    id: match._id,
    source: "demo",
    matchType: match.matchType || "Demo Match",
    status: getStatus(match.status),

    teamA: {
      name: match.teamA?.name || "Team A",
      score: getDemoScore(first),
    },

    teamB: {
      name: match.teamB?.name || "Team B",
      score: getDemoScore(second),
    },

    venue: venueDetails.venue,
    city: venueDetails.city,
    country: venueDetails.country,
    venueVerified: match.venueVerified === true,

    kickoff: match.startTime || null,
  };
};

/* =========================================
   NORMALIZE PROVIDER / FALLBACK MATCH
========================================= */

const normalizeRealMatch = (match, status) => {
  const isLocalFallback =
    match.source === "LOCAL_MONGODB";

  const venueDetails = getVenueDetails(match);

  return {
    id: match.id || match.match_id,

    source: isLocalFallback ? "demo" : "real",

    matchType:
      match.match_type ||
      match.format ||
      match.matchType ||
      match.league ||
      "Cricket",

    status,

    teamA: {
      name: getTeamName(match.home),

      score: formatScore(
        match.score?.home ??
        match.linescore?.home ??
        match.home_score
      ),
    },

    teamB: {
      name: getTeamName(match.away),

      score: formatScore(
        match.score?.away ??
        match.linescore?.away ??
        match.away_score
      ),
    },

    venue: venueDetails.venue,
    city: venueDetails.city,
    country: venueDetails.country,

    venueVerified:
      match.venueVerified === true ||
      match.venue_verified === true,

    kickoff: match.kickoff_utc || null,
  };
};

/* =========================================
   EXTRACT MATCHES FROM API RESPONSE
========================================= */

const normalizeMatchResponse = (response) => {
  const data = response?.data || {};

  const matches = [
    ...(Array.isArray(data.live)
      ? data.live.map((item) =>
          normalizeRealMatch(item, "LIVE")
        )
      : []),

    ...(Array.isArray(data.upcoming)
      ? data.upcoming.map((item) =>
          normalizeRealMatch(item, "UPCOMING")
        )
      : []),

    ...(Array.isArray(data.completed)
      ? data.completed.map((item) =>
          normalizeRealMatch(item, "COMPLETED")
        )
      : []),
  ];

  return matches.filter((match) => match.id);
};

/* =========================================
   MATCHES PAGE
========================================= */

function Matches() {
  const navigate = useNavigate();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dataNotice, setDataNotice] = useState("");

  const [activeScope, setActiveScope] =
    useState("WORLDWIDE");

  const [activeFilter, setActiveFilter] =
    useState("ALL");

  // URL query parameter is the single source of truth for search.
  const searchValue = searchParams.get("search") || "";

  /* =========================================
     LOAD MATCHES
  ========================================= */

  const loadMatches = useCallback(async () => {
    try {
      setError("");
      setDataNotice("");

      let demoResult = null;
      let realResult = null;

      if (activeScope === "INDIA_VENUES") {
        realResult = await getIndiaVenuesMatches();
      } else if (activeScope === "INDIA") {
        realResult = await getIndiaCricketMatches();
      } else {
        const results = await Promise.allSettled([
          api.get("/matches"),
          getCricketMatches(),
        ]);

        demoResult = results[0];
        realResult = results[1];
      }

      /* LOCAL DEMO MATCHES */

      let demoMatches = [];

      if (
        demoResult &&
        demoResult.status === "fulfilled"
      ) {
        const demoData = demoResult.value.data;

        const demoList = Array.isArray(demoData)
          ? demoData
          : Array.isArray(demoData?.matches)
            ? demoData.matches
            : Array.isArray(demoData?.data)
              ? demoData.data
              : [];

        demoMatches = demoList
          .filter((item) => item?._id)
          .map(normalizeDemoMatch);
      }

      /* PROVIDER / INDIA / INDIA VENUES MATCHES */

      // Worldwide uses Promise.allSettled().
      // India and India Venues return direct response.data.
      const realResponse =
        activeScope === "WORLDWIDE"
          ? realResult?.status === "fulfilled"
            ? realResult.value
            : null
          : realResult;

      const realMatches =
        normalizeMatchResponse(realResponse);

      /* ERROR HANDLING */

      const realRequestFailed =
        activeScope === "WORLDWIDE"
          ? !realResult || realResult.status === "rejected"
          : !realResult;

      const demoRequestFailed =
        activeScope === "WORLDWIDE" &&
        demoResult?.status === "rejected";

      if (
        realRequestFailed &&
        (
          activeScope !== "WORLDWIDE" ||
          demoRequestFailed
        )
      ) {
        if (
          activeScope !== "WORLDWIDE" ||
          demoMatches.length === 0
        ) {
          throw new Error(
            activeScope === "INDIA_VENUES"
              ? "Unable to load verified Indian venue matches."
              : activeScope === "INDIA"
                ? "Unable to load India match data."
                : "Unable to connect to the match services."
          );
        }
      }

      /* SET MATCHES */

      if (activeScope !== "WORLDWIDE") {
        setMatches(realMatches);
      } else {
        setMatches([
          ...realMatches,
          ...demoMatches,
        ]);
      }

      /* DATA SOURCE NOTICE */

      if (realResponse?.fallback === true) {
        setDataNotice(
          activeScope === "INDIA_VENUES"
            ? "Cricket provider is temporarily unavailable. Showing verified Indian venue matches saved locally."
            : "Cricket provider is temporarily unavailable. Showing saved local MongoDB matches where available. These are demo records, not verified international fixtures."
        );
      } else if (
        realMatches.some(
          (match) => match.source === "demo"
        )
      ) {
        setDataNotice(
          "Some displayed matches are saved local demo records, not live provider fixtures."
        );
      }

      if (realRequestFailed) {
        setError(
          activeScope === "INDIA_VENUES"
            ? "Unable to refresh Indian venue match data."
            : activeScope === "INDIA"
              ? "Unable to refresh India match data."
              : "Unable to refresh worldwide cricket data."
        );
      }
    } catch (err) {
      console.error("Load Matches Error:", err);

      setMatches([]);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load cricket matches."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeScope]);

  /* =========================================
     INITIAL LOAD AND AUTO REFRESH
  ========================================= */

  useEffect(() => {
    let isActive = true;

    const timeout = setTimeout(() => {
      if (isActive) {
        loadMatches();
      }
    }, 0);

    const interval = setInterval(() => {
      if (isActive) {
        loadMatches();
      }
    }, 60000);

    return () => {
      isActive = false;
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [loadMatches]);

  /* =========================================
     SEARCH
  ========================================= */

  const handleSearch = (value) => {
    const nextParams = new URLSearchParams(searchParams);

    if (value.trim()) {
      nextParams.set("search", value);
    } else {
      nextParams.delete("search");
    }

    setSearchParams(nextParams, {
      replace: true,
    });
  };

  /* =========================================
     CHANGE SCOPE
  ========================================= */

  const handleScopeChange = (scope) => {
    if (scope === activeScope) {
      return;
    }

    setActiveScope(scope);
    setActiveFilter("ALL");
    setLoading(true);
    setError("");
    setDataNotice("");
  };

  /* =========================================
     FILTER MATCHES
  ========================================= */

  const filteredMatches = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    return matches.filter((match) => {
      const matchesFilter =
        activeFilter === "ALL" ||
        match.status === activeFilter;

      const searchableText = [
        match.teamA?.name,
        match.teamB?.name,
        match.matchType,
        match.venue,
        match.city,
        match.country,
        match.source,
      ]
        .join(" ")
        .toLowerCase();

      return (
        matchesFilter &&
        (!query || searchableText.includes(query))
      );
    });
  }, [matches, activeFilter, searchValue]);

  /* =========================================
     MATCH COUNTS
  ========================================= */

  const counts = useMemo(
    () => ({
      ALL: matches.length,

      LIVE: matches.filter(
        (item) => item.status === "LIVE"
      ).length,

      UPCOMING: matches.filter(
        (item) => item.status === "UPCOMING"
      ).length,

      COMPLETED: matches.filter(
        (item) => item.status === "COMPLETED"
      ).length,
    }),
    [matches]
  );

  /* =========================================
     SCORECARD NAVIGATION
  ========================================= */

  const handleScorecard = (match) => {
    if (!match?.id) {
      setError(
        "Match ID is missing. Please refresh the matches."
      );
      return;
    }

    const route =
      match.source === "real"
        ? `/scorecard/real/${encodeURIComponent(match.id)}`
        : `/scorecard/demo/${encodeURIComponent(match.id)}`;

    navigate(route);
  };

  /* =========================================
     LIVE MATCH NAVIGATION
  ========================================= */

  const handleWatchLive = (match) => {
    if (!match?.id || match.source !== "real") {
      setError(
        "Live provider details are unavailable for this demo match."
      );
      return;
    }

    navigate(
      `/live/${encodeURIComponent(match.id)}`
    );
  };

  /* =========================================
     AI MATCH CENTRE NAVIGATION
  ========================================= */

  const handleOpenAI = (match) => {
    if (!match?.id || match.source !== "demo") {
      setError(
        "AI Match Centre is currently available only for demo matches."
      );
      return;
    }

    navigate(
      `/ai-match/${encodeURIComponent(match.id)}`
    );
  };

  /* =========================================
     REFRESH
  ========================================= */

  const handleRefresh = async () => {
    if (refreshing) {
      return;
    }

    setRefreshing(true);
    await loadMatches();
  };

  /* =========================================
     CLEAR FILTERS
  ========================================= */

  const clearFilters = () => {
    setActiveFilter("ALL");
    handleSearch("");
  };

  /* =========================================
     MATCH CARD
  ========================================= */

  const renderMatchCard = (match, index) => (
    <MatchCard
      key={`${match.source || "match"}-${match.id || "unknown"}-${index}`}
      match={match}
      onViewScorecard={() => handleScorecard(match)}
      onWatchLive={() => handleWatchLive(match)}
      onOpenAI={() => handleOpenAI(match)}
    />
  );

  /* =========================================
     UI
  ========================================= */

  return (
    <main className="matches-page matches-dashboard">
      <section className="matches-header">
        <div className="matches-heading-copy">
          <div className="matches-eyebrow">
            <span className="matches-eyebrow-dot" />
            CRICKET MATCH CENTRE
          </div>

          <h1>Matches</h1>

          <p>
            Follow every moment. Explore worldwide
            cricket and matches played at verified
            Indian venues.
          </p>
        </div>

        <button
          type="button"
          className="matches-refresh-button"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={
              refreshing ? "matches-refreshing" : ""
            }
          />

          {refreshing ? "Refreshing..." : "Refresh data"}
        </button>
      </section>

      {/* WORLDWIDE / INDIA VENUES TABS */}

      <section className="matches-scope-section">
        <div className="matches-scope-tabs">
          <button
            type="button"
            className={`matches-scope-tab ${
              activeScope === "WORLDWIDE" ? "active" : ""
            }`}
            onClick={() => handleScopeChange("WORLDWIDE")}
          >
            <Globe size={18} />
            <span>Worldwide Matches</span>
          </button>

          <button
            type="button"
            className={`matches-scope-tab ${
              activeScope === "INDIA_VENUES" ? "active" : ""
            }`}
            onClick={() => handleScopeChange("INDIA_VENUES")}
          >
            <Flag size={18} />
            <span>India Venues</span>
          </button>
        </div>

        <p className="matches-scope-description">
          {activeScope === "INDIA_VENUES"
            ? "All available matches played at verified venues located in India, regardless of the teams playing."
            : "Explore cricket matches from around the world, including matches with unavailable venue details."}
        </p>
      </section>

      {/* MATCH STATISTICS */}

      <section className="matches-stats-grid">
        <article className="matches-stat-card total">
          <span className="matches-stat-icon">
            <Trophy size={19} />
          </span>

          <div className="matches-stat-copy">
            <span className="matches-stat-label">
              Total matches
            </span>
            <strong>{loading ? "—" : counts.ALL}</strong>
          </div>

          <span className="matches-stat-caption">
            All fixtures
          </span>
        </article>

        <article className="matches-stat-card live">
          <span className="matches-stat-icon">
            <Radio size={19} />
          </span>

          <div className="matches-stat-copy">
            <span className="matches-stat-label">
              Live now
            </span>
            <strong>{loading ? "—" : counts.LIVE}</strong>
          </div>

          <span className="matches-stat-caption">
            In progress
          </span>
        </article>

        <article className="matches-stat-card upcoming">
          <span className="matches-stat-icon">
            <CalendarDays size={19} />
          </span>

          <div className="matches-stat-copy">
            <span className="matches-stat-label">
              Upcoming
            </span>
            <strong>{loading ? "—" : counts.UPCOMING}</strong>
          </div>

          <span className="matches-stat-caption">
            Scheduled
          </span>
        </article>

        <article className="matches-stat-card completed">
          <span className="matches-stat-icon">
            <CheckCircle2 size={19} />
          </span>

          <div className="matches-stat-copy">
            <span className="matches-stat-label">
              Completed
            </span>
            <strong>{loading ? "—" : counts.COMPLETED}</strong>
          </div>

          <span className="matches-stat-caption">
            Results available
          </span>
        </article>
      </section>

      {/* SEARCH AND FILTERS */}

      <section className="matches-toolbar">
        <div className="matches-toolbar-top">
          <div className="matches-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search teams, matches or tournaments..."
              value={searchValue}
              onChange={(event) =>
                handleSearch(event.target.value)
              }
              aria-label="Search cricket matches"
            />

            {searchValue && (
              <button
                type="button"
                className="matches-search-clear"
                onClick={() => handleSearch("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <span className="matches-data-note">
            <Activity size={14} />
            Auto-updates every 60 seconds
          </span>
        </div>

        <div className="matches-filter-row">
          <span className="matches-filter-label">
            FILTER BY STATUS
          </span>

          <div className="matches-filters">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`matches-filter ${
                  activeFilter === filter ? "active" : ""
                } ${filter.toLowerCase()}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter === "LIVE" && <Radio size={14} />}
                {filter === "UPCOMING" && (
                  <CalendarDays size={14} />
                )}
                {filter === "COMPLETED" && (
                  <CheckCircle2 size={14} />
                )}
                {filter === "ALL" && <Activity size={14} />}

                <span>
                  {filter === "ALL"
                    ? "All"
                    : filter.charAt(0) +
                      filter.slice(1).toLowerCase()}
                </span>

                <b>{counts[filter]}</b>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* MATCH LIST */}

      <section className="matches-content">
        <div className="matches-list-heading">
          <div>
            <span className="matches-section-kicker">
              {activeScope === "INDIA_VENUES"
                ? "MATCHES AT VERIFIED INDIAN VENUES"
                : "WORLDWIDE MATCH SCHEDULE"}
            </span>

            <h2>
              {activeFilter === "ALL"
                ? activeScope === "INDIA_VENUES"
                  ? "All India venue matches"
                  : "All matches"
                : `${activeFilter.charAt(0)}${activeFilter.slice(1).toLowerCase()} matches`}
            </h2>

            <p>
              {loading
                ? "Loading match information..."
                : `${filteredMatches.length} ${
                    filteredMatches.length === 1
                      ? "match"
                      : "matches"
                  } found`}
            </p>
          </div>

          {!loading && (
            <span className="matches-results-count">
              {filteredMatches.length} RESULTS
            </span>
          )}
        </div>

        {/* DATA SOURCE NOTICE */}

        {dataNotice && (
          <div className="matches-warning-message">
            <Info size={16} />
            <span>{dataNotice}</span>
          </div>
        )}

        {/* API ERROR */}

        {error && matches.length > 0 && (
          <div className="matches-warning-message">
            <Activity size={16} />
            <span>
              Some match data could not be refreshed: {error}
            </span>
          </div>
        )}

        {/* LOADING / ERROR / EMPTY / MATCH CARDS */}

        {loading ? (
          <div className="matches-empty-state">
            <RefreshCw
              size={28}
              className="matches-refreshing"
            />

            <h3>Loading matches</h3>

            <p>
              Fetching cricket fixtures and match information...
            </p>
          </div>
        ) : error && matches.length === 0 ? (
          <div className="matches-empty-state">
            <Activity size={30} />

            <h3>Unable to load matches</h3>

            <p>{error}</p>

            <button
              type="button"
              onClick={handleRefresh}
            >
              Try again
            </button>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="matches-empty-state">
            <Clock3 size={30} />

            <h3>No matches found</h3>

            <p>
              {activeScope === "INDIA_VENUES"
                ? "No matches with verified Indian venue locations are available from the connected data sources right now."
                : "No matches match your current search or filter."}
            </p>

            <button
              type="button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="matches-list">
            {filteredMatches.map(renderMatchCard)}
          </div>
        )}
      </section>
    </main>
  );
}

export default Matches;
