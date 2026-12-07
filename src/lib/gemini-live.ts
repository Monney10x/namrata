import { GoogleGenAI } from "@google/genai";

// Dedicated v1beta Live API client (SDK 3.x defaults to v1, which does not serve BidiGenerateContent).
export const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});
