
const {
  getMatchAIContext,
} = require("./aiContextService");

const {
  generateGeminiContent,
} = require("./geminiRequest");

const generateAICommentary = async (matchId) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing from .env");
  }

  const context = await getMatchAIContext(matchId);

  const prompt = `
You are a professional cricket commentator for Krikbuzz Live.

Generate natural, engaging and accurate cricket commentary.

VERIFIED MATCH DATA:
${JSON.stringify(context, null, 2)}

STRICT ACCURACY RULES:

1. Use ONLY the verified data provided above.
2. Never invent runs, wickets, players, overs or match events.
3. Never assume which team batted first or second.
4. Never associate an innings score with Team A or Team B.
5. Never announce a winner or claim a team won or lost.
6. Never use words such as "chased", "defeated", "victory" or "won".
7. Never calculate or assume a result from innings scores.
8. Do not call a match officially live.
9. You may mention the venue, match format, innings number,
   verified score, run rate and recent deliveries.
10. Player names may be demo names. Never present demo names
    as verified professional cricketers.
11. If the match is completed, describe the recorded scores
    neutrally without announcing the result.
12. If information is unavailable, do not guess.

COMMENTARY STYLE:
- Generate 2-3 concise sentences.
- Use professional cricket broadcasting language.
- Keep the tone exciting but factually neutral.
- Use the brand name Krikbuzz Live.
- Avoid unnecessary greetings.

Return ONLY the commentary text.
`;

  const response = await generateGeminiContent({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-3.5-flash-lite",
    contents: prompt,
  });

  const commentary = response.text?.trim();

  if (!commentary) {
    throw new Error("AI did not generate any commentary.");
  }

  return {
    commentary,
    matchContext: context,
  };
};

module.exports = {
  generateAICommentary,
};
