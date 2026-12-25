
import { useState } from "react";
import { Sparkles, Send } from "lucide-react";

function AICommentary({ commentary = "AI commentary will appear when live match data is available." }) {
  const [question, setQuestion] = useState("");

  const handleAsk = (e) => {
    e.preventDefault();

    if (!question.trim()) return;

    // Backend AI integration will be added later.
    setQuestion("");
  };

  return (
    <section className="ai-commentary">
      <div className="ai-commentary-header">
        <Sparkles size={22} />
        <h2>AI Match Insights</h2>
      </div>

      <div className="commentary-content">
        <p>{commentary}</p>
      </div>

      <form className="ai-question-form" onSubmit={handleAsk}>
        <input
          type="text"
          placeholder="Ask something about the match..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />

        <button type="submit" disabled={!question.trim()}>
          <Send size={18} />
        </button>
      </form>

      <small>AI answers will be connected to verified match data.</small>
    </section>
  );
}

export default AICommentary;
