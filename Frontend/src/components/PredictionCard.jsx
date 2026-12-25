
import { useCallback, useEffect, useState } from "react";
import {
  BrainCircuit,
  Trophy,
  Target,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import api from "../services/api";
import "./PredictionCard.css";

const DEFAULT_MATCH_ID = "6b2a3deaaa77c9bb11101212";

function PredictionCard({
  matchId = DEFAULT_MATCH_ID,
  teamA = "Team A",
  teamB = "Team B",
  onPredict,
}) {
  const [selectedTeam, setSelectedTeam] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [prediction, setPrediction] = useState(null);
  const [matchContext, setMatchContext] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch AI Prediction
  const fetchPrediction = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/ai-predictions/${matchId}`);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Unable to load AI prediction."
        );
      }

      setPrediction(response.data.prediction);
      setMatchContext(response.data.matchContext);
    } catch (err) {
      console.error("AI Prediction Fetch Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load AI prediction."
      );

      setPrediction(null);
      setMatchContext(null);
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  // Initial API Fetch
  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/ai-predictions/${matchId}`);

        if (!isActive) return;

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Unable to load AI prediction."
          );
        }

        setPrediction(response.data.prediction);
        setMatchContext(response.data.matchContext);
      } catch (err) {
        if (!isActive) return;

        console.error("AI Prediction Fetch Error:", err);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load AI prediction."
        );

        setPrediction(null);
        setMatchContext(null);
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isActive = false;
    };
  }, [matchId]);

  // Submit Fan Prediction
  const handleSubmit = () => {
    if (!selectedTeam || submitted || isCompleted) return;

    onPredict?.(selectedTeam);
    setSubmitted(true);
  };

  const actualTeamA =
    matchContext?.teams?.teamA?.name || teamA;

  const actualTeamB =
    matchContext?.teams?.teamB?.name || teamB;

  const isCompleted =
    matchContext?.status === "COMPLETED";

  const firstInnings =
    matchContext?.inningsScores?.firstInnings;

  const secondInnings =
    matchContext?.inningsScores?.secondInnings;

  // Determine actual winner from verified scores
  const getMatchResult = () => {
    if (!isCompleted || !firstInnings || !secondInnings) {
      return "";
    }

    if (secondInnings.runs > firstInnings.runs) {
      return `${actualTeamB} won the match by ${
        10 - secondInnings.wickets
      } wickets.`;
    }

    if (secondInnings.runs < firstInnings.runs) {
      return `${actualTeamA} won the match by ${
        firstInnings.runs - secondInnings.runs
      } runs.`;
    }

    return "The match ended in a tie.";
  };

  const result = getMatchResult();

  return (
    <section className="professional-prediction">
      {/* Header */}
      <div className="pp-header">
        <div className="pp-title">
          <div className="pp-heading-icon">
            <BrainCircuit size={23} />
          </div>

          <div>
            <h2>Match Prediction</h2>
            <p>Make your prediction and explore AI insights.</p>
          </div>
        </div>

        <div className="pp-ai-badge">
          <Sparkles size={15} />
          AI Powered
        </div>
      </div>

      {/* Fan Prediction */}
      <div className="pp-fan-section">
        <h3 className="pp-section-title">
          Who will win this match?
        </h3>

        <div className="pp-team-options">
          {[actualTeamA, actualTeamB].map((team, index) => (
            <button
              key={`prediction-team-${index}`}
              type="button"
              className={`pp-team-card ${
                selectedTeam === team ? "selected" : ""
              }`}
              onClick={() => setSelectedTeam(team)}
              disabled={submitted || isCompleted}
            >
              <Trophy size={20} />
              <span>{team}</span>

              {selectedTeam === team && (
                <CheckCircle size={17} />
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="pp-predict-btn"
          onClick={handleSubmit}
          disabled={!selectedTeam || submitted || isCompleted}
        >
          {submitted
            ? "Prediction Submitted"
            : isCompleted
              ? "Match Completed"
              : "Submit Prediction"}
        </button>

        {submitted && (
          <p className="prediction-success">
            <CheckCircle size={16} />
            Your prediction: {selectedTeam}
          </p>
        )}
      </div>

      {/* AI Insights */}
      <div className="pp-insights">
        <div className="pp-insights-header">
          <h3>
            <BrainCircuit
              size={20}
              style={{ verticalAlign: "middle", marginRight: 8 }}
            />
            AI Match Analysis
          </h3>

          <span className="pp-live-status">
            {isCompleted ? "Match Completed" : "AI Analysis"}
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="pp-loading">
            <RefreshCw size={22} className="spin" />
            AI is analyzing match data...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="pp-error">
            <AlertCircle size={20} />
            <span>{error}</span>

            <button
              type="button"
              className="pp-predict-btn"
              onClick={fetchPrediction}
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        )}

        {/* Prediction Content */}
        {!loading && prediction && (
          <div className="pp-content">
            {/* Scoreboard */}
            <div className="pp-scoreboard">
              <div className="pp-score-team">
                <h4>{actualTeamA}</h4>

                <strong>
                  {firstInnings
                    ? `${firstInnings.runs}/${firstInnings.wickets}`
                    : "-"}
                </strong>

                <span>
                  {firstInnings
                    ? `${firstInnings.overs}.${firstInnings.balls} Overs`
                    : ""}
                </span>
              </div>

              <div className="pp-vs">VS</div>

              <div className="pp-score-team">
                <h4>{actualTeamB}</h4>

                <strong>
                  {secondInnings
                    ? `${secondInnings.runs}/${secondInnings.wickets}`
                    : "-"}
                </strong>

                <span>
                  {secondInnings
                    ? `${secondInnings.overs}.${secondInnings.balls} Overs`
                    : ""}
                </span>
              </div>
            </div>

            {/* Match Result */}
            {isCompleted && result && (
              <div className="pp-winner">
                <Trophy size={23} />

                <div>
                  <strong>{result}</strong>
                  <span>Official result based on match scores</span>
                </div>
              </div>
            )}

            {/* Analysis Cards */}
            <div className="pp-analysis-grid">
              <div className="pp-analysis-card">
                <h4>
                  <BrainCircuit size={17} />
                  Match Analysis
                </h4>

                <p>{prediction.matchAnalysis}</p>
              </div>

              <div className="pp-analysis-card">
                <h4>
                  <Trophy size={17} />
                  Team Performance
                </h4>

                <p>{prediction.teamPerformance}</p>
              </div>

              <div className="pp-analysis-card">
                <h4>
                  <Target size={17} />
                  Next Over Prediction
                </h4>

                <p>
                  {isCompleted
                    ? "Not applicable — match completed."
                    : prediction.nextOverPrediction}
                </p>
              </div>

              <div className="pp-analysis-card">
                <h4>
                  <ShieldCheck size={17} />
                  AI Confidence
                </h4>

                <strong className="pp-confidence-value">
                  {prediction.confidence || "N/A"}
                </strong>
              </div>
            </div>

            {/* Key Factors */}
            <div className="pp-key-factors">
              <h4>Key Match Factors</h4>

              <ul>
                {(prediction.keyFactors || []).map((factor, index) => (
                  <li key={`prediction-factor-${index}`}>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>

            {/* Disclaimer */}
            <p className="pp-disclaimer">
              {prediction.disclaimer ||
                "AI-generated insights are estimates, not guaranteed results."}
            </p>

            {/* Refresh */}
            <button
              type="button"
              className="prediction-refresh"
              onClick={fetchPrediction}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh AI Analysis
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default PredictionCard;
