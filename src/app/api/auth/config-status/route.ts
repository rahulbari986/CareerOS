import { NextResponse } from "next/server";
import { isGoogleOAuthConfigured, isMongoConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    googleOAuthConfigured: isGoogleOAuthConfigured(),
    mongoConfigured: isMongoConfigured(),
  });
}
