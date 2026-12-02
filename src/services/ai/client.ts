import { GoogleGenAI } from "@google/genai";
import type { AIMode } from "@/types/career";

export function isLiveAIAvailable(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

export function getAIMode(): AIMode {
  return isLiveAIAvailable() ? "live" : "demo";
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}
