import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";

/**
 * Astrix internal endpoint: returns a route inventory for Playwright test generation.
 * We intentionally keep it simple and deterministic:
 * - scans app/ for page.tsx|page.jsx|page.ts|page.js
 * - skips internal folders and route groups
 */

function isPageFile(name: string): boolean {
  return ["page.tsx", "page.jsx", "page.ts", "page.js"].includes(name);
}

function isSkippableDir(name: string): boolean {
  return (
    name.startsWith("_") ||
    name === "api" ||
    name === "__astrix" ||
    name === "components" ||
    name === "lib" ||
    name === "styles" ||
    name === "node_modules"
  );
}

function toRoute(relDir: string): string {
  const cleaned = relDir
    .split(path.sep)
    .filter(Boolean)
    .filter(seg => !(seg.startsWith("(") && seg.endsWith(")"))) // route groups
    .join("/");
  return cleaned.length ? `/${cleaned}` : "/";
}

function walk(dir: string, root: string, acc: Set<string>) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let hasPage = false;

  for (const e of entries) {
    if (e.isFile() && isPageFile(e.name)) {
      hasPage = true;
    }
  }

  if (hasPage) {
    const rel = path.relative(root, dir);
    acc.add(toRoute(rel));
  }

  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (isSkippableDir(e.name)) continue;
    // skip route groups dirs, but still walk inside to find leaf pages
    walk(path.join(dir, e.name), root, acc);
  }
}

export async function GET() {
  try {
    const appDir = path.join(process.cwd(), "app");
    const routes = new Set<string>();
    walk(appDir, appDir, routes);

    // ensure stable ordering
    const list = Array.from(routes.values()).sort();

    return NextResponse.json({
      generated_at: new Date().toISOString(),
      routes: list,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "failed_to_generate_routes", detail: String(err?.message || err) },
      { status: 500 }
    );
  }
}
