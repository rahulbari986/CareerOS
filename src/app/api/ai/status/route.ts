import { NextResponse } from "next/server";
import { getAIMode, getGeminiModel, isLiveAIAvailable } from "@/services/ai/client";

export async function GET() {
  return NextResponse.json({
    liveAiAvailable: isLiveAIAvailable(),
    mode: getAIMode(),
    model: isLiveAIAvailable() ? getGeminiModel() : "demo-fallback",
  });
}
