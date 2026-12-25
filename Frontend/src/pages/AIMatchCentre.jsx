
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Sparkles, Send, RefreshCw } from "lucide-react";
import ReactMarkdown from "react-markdown";

import {
  getAICommentary,
  askMatch,
} from "../services/aiService";

import "./AIMatchCentre.css";

const normalizeMarkdown = (content) => {
  return String(content || "").replace(/\\([*_~`])/g, "$1");
};

function AIMatchCentre() {
  const { matchId } = useParams();

  const [commentary, setCommentary] = useState("");
  const [commentaryLoading, setCommentaryLoading] = useState(true);
  const [commentaryError, setCommentaryError] = useState("");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState("");

  // Load AI Commentary
  const loadCommentary = useCallback(async () => {
    if (!matchId) {
      setCommentaryError("Match ID is missing.");
      setCommentaryLoading(false);
      return;
    }

    try {
      setCommentaryLoading(true);
      setCommentaryError("");

      const response = await getAICommentary(matchId);

      if (!response?.success) {
        throw new Error(
          response?.message || "Unable to generate commentary."
        );
      }

      const result =
        response?.data?.commentary ??
        response?.commentary ??
        "";

      setCommentary(
        typeof result === "string"
          ? normalizeMarkdown(result)
          : ""
      );
    } catch (error) {
      console.error("AI commentary error:", error);

      setCommentaryError(
        error.response?.data?.message ||
          error.message ||
          "Failed to load AI commentary."
      );
    } finally {
      setCommentaryLoading(false);
    }
  }, [matchId]);

  // Schedule initial commentary loading after the effect runs.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCommentary();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadCommentary]);

  // Ask Match
  const handleAskMatch = async (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion) {
      setAskError("Please enter a question.");
      return;
    }

    if (trimmedQuestion.length > 500) {
      setAskError("Question cannot exceed 500 characters.");
      return;
    }

    if (!localStorage.getItem("krikbuzz_token")) {
      setAskError("Please log in to use Ask the Match.");
      return;
    }

    try {
      setAskLoading(true);
      setAskError("");
      setAnswer("");

      const response = await askMatch(
        matchId,
        trimmedQuestion
      );

      if (!response?.success) {
        throw new Error(
          response?.message ||
            "Unable to answer your question."
        );
      }

      const aiAnswer =
        response?.result?.answer ??
        response?.data?.result?.answer ??
        response?.data?.answer ??
        response?.answer ??
        "";

      if (!aiAnswer) {
        throw new Error("No answer was returned by AI.");
      }

      setAnswer(normalizeMarkdown(aiAnswer));
    } catch (error) {
      console.error("Ask Match error:", error);

      setAskError(
        error.response?.data?.message ||
          error.message ||
          "Failed to get an answer."
      );
    } finally {
      setAskLoading(false);
    }
  };

  const isLoggedIn = Boolean(
    localStorage.getItem("krikbuzz_token")
  );

  return (
    <div className="ai-match-page">
      <div className="ai-match-container">

        <div className="ai-match-heading">
          <div className="ai-heading-icon">
            <Sparkles size={28} />
          </div>

          <div>
            <h1>AI Match Centre</h1>

            <p>
              Intelligent cricket commentary and match insights powered by AI.
            </p>
          </div>
        </div>

        <div className="ai-match-info">
          <span>Demo Match</span>
          <span>Match ID: {matchId}</span>
        </div>

        <section className="ai-section">
          <div className="ai-section-header">
            <h2>
              <Sparkles size={20} />
              AI Match Commentary
            </h2>

            <button
              type="button"
              className="ai-refresh-btn"
              onClick={loadCommentary}
              disabled={commentaryLoading}
            >
              <RefreshCw
                size={16}
                className={commentaryLoading ? "spin" : ""}
              />
              Regenerate
            </button>
          </div>

          {commentaryLoading ? (
            <p className="ai-loading">
              Generating AI commentary...
            </p>
          ) : commentaryError ? (
            <div className="ai-error">
              <p>{commentaryError}</p>

              <button
                type="button"
                onClick={loadCommentary}
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="ai-commentary-content">
              {commentary ? (
                <ReactMarkdown>
                  {commentary}
                </ReactMarkdown>
              ) : (
                "No commentary available."
              )}
            </div>
          )}
        </section>

        <section className="ai-section">
          <div className="ai-section-header">
            <h2>
              <Send size={20} />
              Ask the Match
            </h2>
          </div>

          <p className="ai-section-description">
            Ask questions about the match score, run rate, innings
            and recorded match events.
          </p>

          <form
            className="ai-question-form"
            onSubmit={handleAskMatch}
          >
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Example: What is the current score and run rate?"
              maxLength={500}
              rows={3}
              disabled={askLoading}
            />

            <div className="ai-question-footer">
              <span>{question.length}/500 characters</span>

              <button
                type="submit"
                disabled={askLoading || !question.trim()}
              >
                <Send size={16} />
                {askLoading ? "Thinking..." : "Ask AI"}
              </button>
            </div>
          </form>

          {askError && (
            <div className="ai-error">
              <p>{askError}</p>

              {!isLoggedIn && (
                <p>
                  <Link to="/login">Login here</Link> to ask match questions.
                </p>
              )}
            </div>
          )}

          {answer && (
            <div className="ai-answer">
              <h3>
                <Sparkles size={18} />
                AI Answer
              </h3>

              <div className="ai-answer-content">
                <ReactMarkdown>
                  {answer}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </section>

        <Link
          to="/matches"
          className="ai-back-link"
        >
          ← Back to Matches
        </Link>

      </div>
    </div>
  );
}

export default AIMatchCentre;
