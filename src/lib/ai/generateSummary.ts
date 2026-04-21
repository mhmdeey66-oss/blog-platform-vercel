import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function generateSummary(input: {
  title: string;
  body: string;
  targetWords?: number;
}) {
  const apiKey = process.env.GOOGLE_AI_API_KEY;

  // 🔒 If no key → fallback
  if (!apiKey || apiKey === "your_google_ai_key") {
    return fallbackSummary(input.body);
  }

  const targetWords = input.targetWords ?? 200;
  const genAI = new GoogleGenerativeAI(apiKey);

  const modelCandidates = [
    process.env.GOOGLE_AI_MODEL?.trim(),
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
  ].filter(Boolean) as string[];

  const prompt = `
Summarize this blog in about ${targetWords} words.
Plain text only.

Title: ${input.title}

Body:
${input.body}
`;

  try {
    for (const modelName of modelCandidates) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();

        return text || fallbackSummary(input.body);
      } catch (e: any) {
        // 👉 If quota error → fallback immediately
        if (e.message?.includes("quota") || e.message?.includes("429")) {
          console.log("Quota exceeded → using fallback");
          return fallbackSummary(input.body);
        }

        // Try next model if model not found
        if (e.message?.includes("not found")) continue;

        throw e;
      }
    }

    return fallbackSummary(input.body);
  } catch (err) {
    console.log("AI failed → fallback used");
    return fallbackSummary(input.body);
  }
}

// ✅ Simple fallback
function fallbackSummary(content: string) {
  return content.slice(0, 200) + "...";
}