import { NextResponse } from "next/server";
import { isMongoConfigured } from "@/lib/env";
import { MongoNotConfiguredError } from "@/lib/mongodb";
import {
  parseJsonBody,
  requireAuthenticatedUser,
} from "@/services/ai/requestGuard";
import {
  loadWorkspaceByEmail,
  resetWorkspaceByEmail,
  saveWorkspaceByEmail,
} from "@/services/storage/mongoWorkspaceRepo";
import { isProfileComplete } from "@/utils/profileCompleteness";

function handleWorkspaceError(error: unknown) {
  if (error instanceof MongoNotConfiguredError) {
    return NextResponse.json(
      {
        configured: false,
        code: "DB_NOT_CONFIGURED",
        message:
          "MongoDB persistence is not configured yet. Add MONGODB_URI to .env.local.",
      },
      { status: 200 }
    );
  }
  return NextResponse.json(
    { error: "Unable to access user workspace storage." },
    { status: 500 }
  );
}

export async function GET() {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  if (!isMongoConfigured()) {
    return NextResponse.json({
      configured: false,
      code: "DB_NOT_CONFIGURED",
      email: authResult.email,
    });
  }

  try {
    const state = await loadWorkspaceByEmail({
      email: authResult.email,
      name: authResult.name,
      image: authResult.image,
    });
    return NextResponse.json({
      configured: true,
      workspace: state,
      email: authResult.email,
      profileComplete: isProfileComplete(state.profile),
    });
  } catch (error) {
    return handleWorkspaceError(error);
  }
}

export async function PUT(request: Request) {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  const parsed = await parseJsonBody<{ workspace?: unknown }>(request, 524_288);
  if (!parsed.ok) return parsed.response;

  if (!isMongoConfigured()) {
    return NextResponse.json({
      configured: false,
      code: "DB_NOT_CONFIGURED",
      email: authResult.email,
    });
  }

  const candidateState = parsed.data?.workspace ?? parsed.data;
  try {
    const saved = await saveWorkspaceByEmail(
      {
        email: authResult.email,
        name: authResult.name,
        image: authResult.image,
      },
      candidateState
    );
    return NextResponse.json({
      configured: true,
      workspace: saved,
      email: authResult.email,
      profileComplete: isProfileComplete(saved.profile),
    });
  } catch (error) {
    return handleWorkspaceError(error);
  }
}

export async function DELETE() {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  if (!isMongoConfigured()) {
    return NextResponse.json({
      configured: false,
      code: "DB_NOT_CONFIGURED",
      email: authResult.email,
    });
  }

  try {
    const reset = await resetWorkspaceByEmail({
      email: authResult.email,
      name: authResult.name,
      image: authResult.image,
    });
    return NextResponse.json({
      configured: true,
      workspace: reset,
      email: authResult.email,
      profileComplete: isProfileComplete(reset.profile),
    });
  } catch (error) {
    return handleWorkspaceError(error);
  }
}
