
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  RefreshCw,
  Search,
  AlertCircle,
  MapPin,
  Clock,
  Trophy,
  ChevronRight,
  CalendarCheck,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import { getCricketMatches } from "../services/cricketService";
import "./Upcoming.css";

function getTeamName(team) {
  if (typeof team === "string") return team;

  return team?.name || team?.short_name || team?.shortName || "Team";
}

function formatMatchDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getMatchDate(match) {
  return (
    match.kickoff_utc ||
    match.start_date ||
    match.start_time ||
    match.date ||
    null
  );
}

function getUpcomingMatches(response) {
  // getCricketMatches() already returns Axios response.data.
  // Provider's upcoming array is inside response.data.upcoming.
  const result = response?.data;

  if (Array.isArray(result?.upcoming)) {
    return result.upcoming;
  }

  // Fallback for APIs returning a direct array.
  if (Array.isArray(result)) {
    const now = Date.now();

    return result.filter((match) => {
      const status = String(
        match.status?.name ||
          match.status ||
          match.state?.status ||
          ""
      ).toLowerCase();

      if (
        /live|in.?progress|completed|finished|result|abandoned|cancelled|canceled/.test(
          status
        )
      ) {
        return false;
      }

      const matchDate = getMatchDate(match);
      const kickoffTime = matchDate
        ? new Date(matchDate).getTime()
        : NaN;

      return (
        /upcoming|scheduled|fixture|not.?started|ns/.test(status) ||
        (!status &&
          Number.isFinite(kickoffTime) &&
          kickoffTime > now)
      );
    });
  }

  return [];
}

function Upcoming() {
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadUpcomingMatches = useCallback(async () => {
    try {
      setError("");

      const response = await getCricketMatches();
      const upcomingMatches = getUpcomingMatches(response);

      setMatches(upcomingMatches);
    } catch (err) {
      console.error("Upcoming matches error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load upcoming matches. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadUpcomingMatches();
    }, 0);

    const interval = setInterval(loadUpcomingMatches, 60000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [loadUpcomingMatches]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUpcomingMatches();
  };

  const filteredMatches = matches.filter((match) => {
    const home = getTeamName(
      match.home || match.home_team
    ).toLowerCase();

    const away = getTeamName(
      match.away || match.away_team
    ).toLowerCase();

    const competition = String(
      match.league?.name ||
        match.competition?.name ||
        match.match_type ||
        match.league ||
        ""
    ).toLowerCase();

    const query = search.trim().toLowerCase();

    return (
      home.includes(query) ||
      away.includes(query) ||
      competition.includes(query)
    );
  });

  return (
    <main className="upcoming-page">
      <section className="upcoming-hero">
        <div className="upcoming-hero-content">
          <div className="upcoming-eyebrow">
            <span className="upcoming-eyebrow-dot" />
            CRICKET FIXTURE CENTRE
          </div>

          <h1>
            Upcoming <span>Matches</span>
          </h1>

          <p>
            Stay ahead of the game. Explore upcoming fixtures,
            match schedules and important cricket encounters.
          </p>

          <div className="upcoming-hero-tags">
            <span>
              <CalendarCheck size={15} />
              Match Schedule
            </span>

            <span>
              <ShieldCheck size={15} />
              Fixture Updates
            </span>
          </div>
        </div>

        <div className="upcoming-hero-art">
          <div className="upcoming-hero-glow" />
          <div className="upcoming-hero-ball">
            <Trophy size={70} strokeWidth={1.3} />
          </div>
          <div className="upcoming-hero-spark upcoming-spark-one">
            <Sparkles size={22} />
          </div>
          <div className="upcoming-hero-spark upcoming-spark-two">
            <CalendarDays size={24} />
          </div>
        </div>
      </section>

      <section className="upcoming-stats">
        <article className="upcoming-stat-card">
          <div className="upcoming-stat-icon blue">
            <CalendarDays size={23} />
          </div>

          <div className="upcoming-stat-info">
            <span>Upcoming Fixtures</span>
            <strong>{matches.length}</strong>
            <small>Scheduled matches</small>
          </div>
        </article>

        <article className="upcoming-stat-card">
          <div className="upcoming-stat-icon purple">
            <Trophy size={23} />
          </div>

          <div className="upcoming-stat-info">
            <span>Matches Found</span>
            <strong>{filteredMatches.length}</strong>
            <small>Based on your search</small>
          </div>
        </article>

        <article className="upcoming-stat-card">
          <div className="upcoming-stat-icon cyan">
            <Clock size={23} />
          </div>

          <div className="upcoming-stat-info">
            <span>Auto Updates</span>
            <strong>60s</strong>
            <small>Schedule refresh interval</small>
          </div>
        </article>
      </section>

      <section className="upcoming-controls">
        <div className="upcoming-section-heading">
          <div>
            <span className="upcoming-section-label">
              FIXTURE EXPLORER
            </span>
            <h2>Match Schedule</h2>
            <p>Find your next cricket match.</p>
          </div>

          <button
            type="button"
            className="upcoming-refresh-btn"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={17}
              className={refreshing ? "spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="upcoming-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search by team or competition..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {search && (
            <button
              type="button"
              className="upcoming-clear-search"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="upcoming-error">
          <AlertCircle size={21} />

          <div>
            <strong>Unable to load fixtures</strong>
            <p>{error}</p>
          </div>

          <button type="button" onClick={handleRefresh}>
            Try Again
          </button>
        </div>
      )}

      <section className="upcoming-results">
        <div className="upcoming-results-heading">
          <div>
            <h2>Upcoming Fixtures</h2>
            <p>
              {loading
                ? "Fetching the latest cricket schedule..."
                : `${filteredMatches.length} matches available`}
            </p>
          </div>

          <span className="upcoming-results-count">
            {filteredMatches.length} MATCHES
          </span>
        </div>

        {loading ? (
          <div className="upcoming-state">
            <div className="upcoming-loading-icon">
              <RefreshCw size={30} className="spin" />
            </div>
            <h3>Loading Fixtures</h3>
            <p>Getting the latest upcoming cricket matches...</p>
          </div>
        ) : !error && filteredMatches.length === 0 ? (
          <div className="upcoming-state">
            <div className="upcoming-empty-icon">
              {search ? (
                <Search size={34} />
              ) : (
                <CalendarDays size={36} />
              )}
            </div>

            <h3>
              {search
                ? "No Matching Fixtures"
                : "No Upcoming Matches Found"}
            </h3>

            <p>
              {search
                ? "Try another team name or competition."
                : "There are currently no upcoming fixtures in the provider response. Please check again later."}
            </p>

            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
              >
                Clear Search
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "spin" : ""}
                />
                Refresh Fixtures
              </button>
            )}
          </div>
        ) : (
          <div className="upcoming-match-list">
            {filteredMatches.map((match, index) => {
              const matchId =
                match.id ||
                match._id ||
                `upcoming-${index}`;

              const home = match.home || match.home_team;
              const away = match.away || match.away_team;

              const competition =
                match.league?.name ||
                match.competition?.name ||
                match.match_type ||
                match.league ||
                "Cricket Match";

              return (
                <article
                  className="upcoming-match-card"
                  key={matchId}
                >
                  <div className="upcoming-card-top">
                    <div className="upcoming-card-competition">
                      <Trophy size={15} />
                      {competition}
                    </div>

                    <span className="upcoming-status">
                      <span />
                      UPCOMING
                    </span>
                  </div>

                  <div className="upcoming-card-teams">
                    <div className="upcoming-team">
                      <div className="upcoming-team-avatar home">
                        {getTeamName(home)
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <strong>{getTeamName(home)}</strong>
                      <small>HOME TEAM</small>
                    </div>

                    <div className="upcoming-vs">
                      <span>VS</span>
                      <div />
                    </div>

                    <div className="upcoming-team">
                      <div className="upcoming-team-avatar away">
                        {getTeamName(away)
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <strong>{getTeamName(away)}</strong>
                      <small>AWAY TEAM</small>
                    </div>
                  </div>

                  <div className="upcoming-card-divider" />

                  <div className="upcoming-card-details">
                    <div>
                      <Clock size={17} />
                      <span>
                        <small>MATCH DATE & TIME</small>
                        <strong>
                          {formatMatchDate(getMatchDate(match))}
                        </strong>
                      </span>
                    </div>

                    <div>
                      <MapPin size={17} />
                      <span>
                        <small>VENUE</small>
                        <strong>
                          {match.venue?.name ||
                            match.venue ||
                            "Venue unavailable"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="upcoming-card-footer">
                    <span>
                      ID: {String(matchId).slice(0, 18)}
                    </span>

                    {match.id && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/scorecard/real/${encodeURIComponent(match.id)}`
                          )
                        }
                      >
                        Match Details
                        <ChevronRight size={17} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="upcoming-disclaimer">
        <ShieldCheck size={17} />
        <p>
          Fixture availability depends on the connected cricket
          data provider. Schedule information may vary across
          competitions and regions.
        </p>
      </div>
    </main>
  );
}

export default Upcoming;
