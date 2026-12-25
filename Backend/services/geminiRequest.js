const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  const message = String(
    error?.message || error || ""
  ).toLowerCase();

  const status = Number(
    error?.status ||
    error?.statusCode ||
    error?.code
  );

  return (
    [429, 500, 502, 503, 504].includes(status) ||
    message.includes("429") ||
    message.includes("500") ||
    message.includes("502") ||
    message.includes("503") ||
    message.includes("504") ||
    message.includes("resource_exhausted") ||
    message.includes("unavailable") ||
    message.includes("high demand") ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  );
};

const generateGeminiContent = async ({
  apiKey,
  model,
  contents,
  maxAttempts = 3,
}) => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing from .env");
  }

  const { GoogleGenAI } = require("@google/genai");
  const ai = new GoogleGenAI({ apiKey });

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(
        `Gemini AI request: ${model} | Attempt ${attempt}/${maxAttempts}`
      );

      return await ai.models.generateContent({
        model,
        contents,
      });
    } catch (error) {
      if (
        attempt === maxAttempts ||
        !isRetryableError(error)
      ) {
        console.error(
          "Gemini AI request failed:",
          error.message
        );

        if (isRetryableError(error)) {
          throw new Error(
            "Gemini AI is temporarily busy or rate-limited. Please try again later."
          );
        }

        throw error;
      }

      const delay = attempt * 2000;

      console.warn(
        `Gemini temporarily unavailable. Retrying in ${delay / 1000} seconds...`
      );

      await sleep(delay);
    }
  }
};

module.exports = {
  generateGeminiContent,
};