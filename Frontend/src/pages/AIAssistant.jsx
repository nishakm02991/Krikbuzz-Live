
import { useCallback, useRef, useState } from "react";
import {
  Brain,
  Send,
  UserRound,
  Sparkles,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  Trash2,
  Bot,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import { askMatch } from "../services/aiService";
import { useAuth } from "../context/AuthContext";

import "./AIAssistant.css";

const DEMO_MATCH_ID = "6b2a3deaaa77c9bb11101212";

const SUGGESTIONS = [
  "What is the current match score?",
  "Who is performing better in this match?",
  "Explain the current run rate.",
  "What could be the winning strategy?",
];

// Extract AI answer from the backend response
function getAIAnswer(response) {
  const answer =
    response?.result?.answer ||
    response?.result?.response ||
    response?.data?.result?.answer ||
    response?.data?.result?.response ||
    response?.data?.answer ||
    response?.answer ||
    response?.data?.response ||
    response?.response ||
    response?.message;

  if (
    answer === undefined ||
    answer === null ||
    answer === ""
  ) {
    return "The AI service did not return an answer. Please try again.";
  }

  return typeof answer === "string"
    ? answer
    : JSON.stringify(answer, null, 2);
}

function AIAssistant() {
  const { user } = useAuth();

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(false);
  const messageEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messageEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    });
  }, []);

  const sendQuestion = async (event, selectedQuestion) => {
    event?.preventDefault();

    const userQuestion = (
      selectedQuestion ?? question
    ).trim();

    if (!userQuestion || requestRef.current) return;

    if (!user) {
      setError(
        "Please login to ask questions to the AI assistant."
      );
      return;
    }

    const userMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: userQuestion,
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    setQuestion("");
    setError("");
    setLoading(true);
    requestRef.current = true;

    scrollToBottom();

    try {
      const response = await askMatch(
        DEMO_MATCH_ID,
        userQuestion
      );

      const answer = getAIAnswer(response);

      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: answer,
        },
      ]);
    } catch (err) {
      console.error("AI Assistant Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to get an AI response. Please try again."
      );
    } finally {
      setLoading(false);
      requestRef.current = false;
      scrollToBottom();
    }
  };

  const clearChat = () => {
    if (requestRef.current) return;

    setMessages([]);
    setQuestion("");
    setError("");
  };

  const handleSuggestion = (suggestion) => {
    if (loading || !user) return;

    setQuestion(suggestion);
  };

  return (
    <main className="ai-assistant-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Brain size={30} />
        </div>

        <h1>AI Cricket Assistant</h1>

        <p>
          Ask cricket questions and get AI-powered match insights.
        </p>
      </section>

      <section className="ai-assistant-container">
        <div className="ai-assistant-header">
          <div className="ai-assistant-avatar">
            <Sparkles size={23} />
          </div>

          <div>
            <h2>Krikbuzz AI Assistant</h2>
            <p>Demo Match: India vs Australia</p>
          </div>

          <button
            type="button"
            onClick={clearChat}
            disabled={loading || messages.length === 0}
            title="Clear conversation"
          >
            <Trash2 size={17} />
            Clear Chat
          </button>
        </div>

        <div className="ai-chat-messages">
          {messages.length === 0 ? (
            <div className="ai-assistant-welcome">
              <div className="ai-welcome-icon">
                <Bot size={45} />
              </div>

              <h2>How can I help you?</h2>

              <p>
                Ask me about the selected demo match, its score,
                run rate and available match statistics.
              </p>

              {user && (
                <div className="ai-suggestions">
                  {SUGGESTIONS.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => handleSuggestion(item)}
                      disabled={loading}
                    >
                      <MessageSquare size={15} />
                      {item}
                    </button>
                  ))}
                </div>
              )}

              {!user && (
                <p className="ai-login-note">
                  Please login to start asking questions.
                </p>
              )}
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`ai-chat-message ${message.role}`}
              >
                <div className="ai-message-avatar">
                  {message.role === "user" ? (
                    <UserRound size={19} />
                  ) : (
                    <Brain size={19} />
                  )}
                </div>

                <div className="ai-message-content">
                  <span>
                    {message.role === "user"
                      ? user?.name || "You"
                      : "Krikbuzz AI"}
                  </span>

                  {message.role === "assistant" ? (
                    <ReactMarkdown>
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    <p>{message.content}</p>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="ai-thinking">
              <RefreshCw size={18} className="spin" />
              <span>AI is thinking...</span>
            </div>
          )}

          <div ref={messageEndRef} />
        </div>

        {error && (
          <div className="ai-assistant-error">
            <AlertCircle size={19} />
            <span>{error}</span>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const lastUserMessage = [...messages]
                    .reverse()
                    .find(
                      (message) => message.role === "user"
                    );

                  if (lastUserMessage) {
                    setQuestion(lastUserMessage.content);
                    setError("");
                  }
                }}
                disabled={loading}
              >
                Retry
              </button>
            )}
          </div>
        )}

        <form
          className="ai-assistant-input"
          onSubmit={sendQuestion}
        >
          <input
            type="text"
            placeholder={
              user
                ? "Ask anything about the demo match..."
                : "Login to ask questions..."
            }
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
              if (error) setError("");
            }}
            disabled={loading || !user}
          />

          <button
            type="submit"
            disabled={!question.trim() || loading || !user}
          >
            <Send size={19} />
            Send
          </button>
        </form>

        {!user && (
          <p className="ai-login-note">
            Please login to use the AI Assistant.
          </p>
        )}
      </section>

      <p className="ai-assistant-note">
        AI responses are based on the selected demo match and available
        match data. This assistant is not yet connected to every real
        cricket fixture.
      </p>
    </main>
  );
}

export default AIAssistant;
