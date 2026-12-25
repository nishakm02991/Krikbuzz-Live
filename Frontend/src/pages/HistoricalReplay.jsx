
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  History,
  CalendarDays,
  MapPin,
  Trophy,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Radio,
  Filter,
  AlertCircle,
} from "lucide-react";

import { getReplayMatches } from "../services/replayService";
import "./HistoricalReplay.css";

// Format date safely
const formatMatchDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Safely get team names
const getTeamName = (teams, index) => {
  if (!Array.isArray(teams)) return null;

  const team = teams[index];

  return typeof team === "string" && team.trim()
    ? team
    : null;
};

function HistoricalReplay() {
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMatches, setTotalMatches] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [error, setError] = useState("");

  // SEARCH DEBOUNCE
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // FETCH HISTORICAL MATCHES
  useEffect(() => {
    let isActive = true;

    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getReplayMatches(
          debouncedSearch,
          page,
          12
        );

        if (!isActive) return;

        const result = response?.data;

        if (!response?.success || !result) {
          throw new Error(
            response?.message || "Invalid historical matches response."
          );
        }

        const matchList = Array.isArray(result.matches)
          ? result.matches
          : [];

        setMatches(matchList);

        setTotalMatches(Number(result.total) || 0);

        setTotalPages(
          Math.max(1, Number(result.totalPages) || 1)
        );
      } catch (err) {
        if (!isActive) return;

        console.error("Historical Matches Error:", err);

        setError(
          err.message || "Unable to load historical matches."
        );

        setMatches([]);
        setTotalMatches(0);
        setTotalPages(1);
      } finally {
        if (isActive) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchMatches();

    return () => {
      isActive = false;
    };
  }, [debouncedSearch, page, refreshKey]);

  // SEARCH HANDLER
  const handleSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  // CLEAR SEARCH
  const handleClearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  };

  // REPLAY NAVIGATION
  const openReplay = (matchId) => {
    if (!matchId) {
      setError("Replay match ID is unavailable.");
      return;
    }

    navigate(`/replay/${encodeURIComponent(String(matchId))}`);
  };

  // MANUAL REFRESH
  const handleRefresh = () => {
    if (loading) return;

    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  };

  // PAGINATION
  const goToPreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const goToNextPage = () => {
    setPage((current) => Math.min(totalPages, current + 1));
  };

  return (
    <main className="historical-replay-page replay-dashboard">

      {/* HEADER */}
      <section className="replay-page-header">
        <div>
          <span className="replay-eyebrow">
            <History size={16} />
            KRIKBUZZ CRICKET ARCHIVE
          </span>

          <h1>Historical Replay</h1>

          <p>
            Relive memorable cricket matches with ball-by-ball
            historical replays.
          </p>
        </div>

        <div className="replay-header-actions">
          <button
            type="button"
            className="replay-refresh-button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "replay-spinner" : ""}
            />
            Refresh
          </button>

          <div className="replay-header-icon">
            <History size={35} />
          </div>
        </div>
      </section>

      {/* SEARCH */}
      <section className="replay-search-section">
        <div className="replay-search-box">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search teams, tournaments or venues..."
            value={search}
            onChange={handleSearch}
            aria-label="Search historical cricket matches"
          />

          {search && (
            <button
              type="button"
              className="replay-clear-search"
              onClick={handleClearSearch}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="replay-result-label">
          <Filter size={15} />

          <span>
            {loading
              ? "Searching archive..."
              : `${totalMatches} historical matches found`}
          </span>
        </div>
      </section>

      {/* ARCHIVE INFORMATION */}
      <section className="replay-info-banner">
        <div className="replay-info-icon">
          <Radio size={22} />
        </div>

        <div>
          <h3>Cricket Match Archive</h3>

          <p>
            Browse available historical T20 matches and explore
            their recorded ball-by-ball events.
          </p>
        </div>
      </section>

      {/* LOADING */}
      {loading && (
        <div className="replay-loading">
          <LoaderCircle
            size={32}
            className="replay-spinner"
          />

          <h3>Loading Historical Matches</h3>

          <p>
            Fetching match records from the cricket archive...
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="replay-error">
          <AlertCircle size={28} />

          <h3>Unable to Load Archive</h3>

          <p>{error}</p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && matches.length === 0 && (
        <div className="replay-empty">
          <History size={42} />

          <h3>No Historical Matches Found</h3>

          <p>
            {search
              ? "Try another team name, tournament or venue."
              : "No historical match records are currently available."}
          </p>

          {search && (
            <button
              type="button"
              onClick={handleClearSearch}
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* MATCH GRID */}
      {!loading && !error && matches.length > 0 && (
        <>
          <div className="replay-section-heading">
            <div>
              <h2>Historical Matches</h2>

              <p>
                Showing {matches.length} of {totalMatches} matches
                {" · "}
                Page {page} of {totalPages}
              </p>
            </div>

            <span className="replay-archive-badge">
              <History size={14} />
              ARCHIVE
            </span>
          </div>

          <div className="historical-match-grid">
            {matches.map((match) => {
              const teamOne = getTeamName(match.teams, 0);
              const teamTwo = getTeamName(match.teams, 1);

              return (
                <article
                  className="historical-match-card"
                  key={match.id}
                >
                  {/* CARD HEADER */}
                  <div className="historical-card-top">
                    <span className="historical-format">
                      {match.matchType || "Format unavailable"}
                    </span>

                    <span className="historical-label">
                      <History size={13} />
                      ARCHIVE
                    </span>
                  </div>

                  {/* TOURNAMENT */}
                  <div className="historical-tournament">
                    <Trophy size={15} />

                    <span>
                      {match.event || "Event not specified"}
                    </span>
                  </div>

                  {/* TEAMS */}
                  <div className="historical-teams">
                    <div className="historical-team">
                      <span className="historical-team-avatar">
                        {teamOne
                          ? teamOne.charAt(0).toUpperCase()
                          : "?"}
                      </span>

                      <strong>
                        {teamOne || "Team unavailable"}
                      </strong>
                    </div>

                    <span className="historical-vs">VS</span>

                    <div className="historical-team">
                      <span className="historical-team-avatar">
                        {teamTwo
                          ? teamTwo.charAt(0).toUpperCase()
                          : "?"}
                      </span>

                      <strong>
                        {teamTwo || "Team unavailable"}
                      </strong>
                    </div>
                  </div>

                  {/* MATCH DETAILS */}
                  <div className="historical-match-info">
                    <span>
                      <CalendarDays size={15} />
                      {formatMatchDate(match.date)}
                    </span>

                    <span>
                      <MapPin size={15} />
                      {match.venue || "Venue unavailable"}
                    </span>
                  </div>

                  {/* WINNER */}
                  {match.winner && (
                    <div className="historical-result">
                      <Trophy size={14} />

                      <span>
                        Winner: <strong>{match.winner}</strong>
                      </span>
                    </div>
                  )}

                  {/* REPLAY BUTTON */}
                  <button
                    type="button"
                    className="historical-replay-btn"
                    onClick={() => openReplay(match.id)}
                    disabled={!match.id}
                  >
                    Watch Ball-by-Ball Replay

                    <ChevronRight size={18} />
                  </button>
                </article>
              );
            })}
          </div>

          {/* PAGINATION */}
          <div className="replay-pagination">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={goToPreviousPage}
            >
              Previous
            </button>

            <span>
              Page <strong>{page}</strong> of{" "}
              <strong>{totalPages}</strong>
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={goToNextPage}
            >
              Next
            </button>
          </div>
        </>
      )}

      {/* CRICSHEET ATTRIBUTION */}
      <div className="cricsheet-attribution">
        Contains information from{" "}

        <a
          href="https://cricsheet.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Cricsheet
        </a>

        , made available under the{" "}

        <a
          href="https://opendatacommons.org/licenses/by/1-0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          ODC Attribution License
        </a>.
      </div>

    </main>
  );
}

export default HistoricalReplay;
