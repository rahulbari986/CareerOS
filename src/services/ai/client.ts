import { GoogleGenAI, type Schema } from "@google/genai";
import type { AIMode } from "@/types/career";

/**
 * Returns true when a server-side Gemini API key is configured.
 */
export function isLiveAIAvailable(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

/**
 * Resolves the active CareerOS AI execution mode ("live" or "demo").
 */
export function getAIMode(): AIMode {
  return isLiveAIAvailable() ? "live" : "demo";
}

/**
 * Reads the configured Gemini model identifier from GEMINI_MODEL.
 */
export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

/**
 * Instantiates a server-only GoogleGenAI SDK client or returns null in Demo Mode.
 */
export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Executes a structured JSON Gemini call and parses the returned JSON safely.
 */
export async function executeGeminiJson<T>(
  client: GoogleGenAI,
  contents: string,
  responseSchema: Schema
): Promise<T | null> {
  const response = await client.models.generateContent({
    model: getGeminiModel(),
    contents,
    config: {
      responseMimeType: "application/json",
      responseSchema,
    },
  });
  const text = response.text;
  if (!text) return null;
  return JSON.parse(text) as T;
}
