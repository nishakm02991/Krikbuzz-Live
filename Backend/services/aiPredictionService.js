
const { GoogleGenAI } = require("@google/genai");
const {
  getMatchAIContext,
} = require("./aiContextService");

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Check temporary Gemini server errors
const isTemporaryError = (error) => {
  const message = String(error.message || "").toLowerCase();

  return (
    error.status === 503 ||
    error.status === 429 ||
    message.includes("503") ||
    message.includes("429") ||
    message.includes("unavailable") ||
    message.includes("high demand") ||
    message.includes("overloaded") ||
    message.includes("resource exhausted")
  );
};

// Generate AI response with automatic retry
const generateWithRetry = async (ai, model, prompt) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(
        `Gemini AI request: ${model} | Attempt ${attempt}/${maxAttempts}`
      );

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });

      if (!response || !response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      return response;

    } catch (error) {
      console.error(
        `Gemini attempt ${attempt} failed:`,
        error.message
      );

      if (!isTemporaryError(error) || attempt === maxAttempts) {
        throw error;
      }

      const waitTime = attempt * 3000;

      console.log(
        `Gemini busy. Retrying after ${waitTime / 1000} seconds...`
      );

      await delay(waitTime);
    }
  }

  throw new Error("Gemini AI is temporarily unavailable.");
};

// Main AI Prediction Service
const generateAIMatchPrediction = async (matchId) => {
  try {
    // 1. Validate API key
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is missing from .env");
    }

    // 2. Fetch verified match context
    const context = await getMatchAIContext(matchId);

    if (!context) {
      throw new Error("Unable to fetch match data.");
    }

    // 3. Initialize Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    // 4. Select model
    const model =
      process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    // 5. Prepare prompt
    const prompt = `
You are an expert cricket match analyst for Krikbuzz Live.

Analyze ONLY the verified match data below.

MATCH DATA:
${JSON.stringify(context, null, 2)}

Generate a concise cricket match prediction.

Include:
1. Current match situation.
2. Team performance analysis.
3. Estimated next-over run range.
4. Important factors affecting the match.
5. Prediction confidence: LOW, MEDIUM or HIGH.

STRICT RULES:
- Use only the supplied match data.
- Never invent player statistics or match events.
- Never invent scores, wickets or overs.
- Do not declare a winner if data is insufficient.
- Consider current innings, wickets and run rate.
- If match data is limited, use LOW confidence.
- Predictions are estimates, not guaranteed results.
- Return valid JSON only.
- Do not use Markdown or code fences.

Return this exact JSON structure:

{
  "matchAnalysis": "Current match situation",
  "teamPerformance": "Team performance analysis",
  "nextOverPrediction": "Estimated next-over run range",
  "keyFactors": [
    "Important factor 1",
    "Important factor 2",
    "Important factor 3"
  ],
  "confidence": "LOW",
  "disclaimer": "This is an AI-generated estimate, not a guaranteed result."
}
`;

    // 6. Generate response with retry
    const response = await generateWithRetry(
      ai,
      model,
      prompt
    );

    // 7. Parse JSON
    let prediction;

    try {
      prediction = JSON.parse(response.text);
    } catch (error) {
      console.error("AI JSON Parsing Error:", error.message);
      throw new Error("AI returned an invalid JSON response.");
    }

    // 8. Validate response
    if (
      !prediction.matchAnalysis ||
      !prediction.teamPerformance ||
      !prediction.nextOverPrediction ||
      !Array.isArray(prediction.keyFactors) ||
      !["LOW", "MEDIUM", "HIGH"].includes(
        prediction.confidence
      )
    ) {
      throw new Error("AI prediction response is incomplete.");
    }

    // 9. Return prediction
    return {
      prediction: {
        matchAnalysis: prediction.matchAnalysis,
        teamPerformance: prediction.teamPerformance,
        nextOverPrediction: prediction.nextOverPrediction,
        keyFactors: prediction.keyFactors,
        confidence: prediction.confidence,
        disclaimer:
          prediction.disclaimer ||
          "This is an AI-generated estimate, not a guaranteed result.",
      },
      matchContext: context,
      sequenceNumber: context.sequenceNumber,
    };

  } catch (error) {
    console.error("AI Prediction Service Error:", error.message);
    throw error;
  }
};

module.exports = {
  generateAIMatchPrediction,
};
