import { NextResponse } from "next/server";

/**
 * Astrix internal endpoint: build metadata used for IQ/environment verification.
 * Keep it safe: no secrets, just non-sensitive identifiers.
 */

export async function GET() {
  const sha =
    process.env.NEXT_PUBLIC_BUILD_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    "unknown";
  const envName = process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || "unknown";

  return NextResponse.json({
    generated_at: new Date().toISOString(),
    build_sha: sha,
    app_env: envName,
  });
}
