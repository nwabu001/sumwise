// Builds the static site for Cloudflare Pages into ./out.
// Next.js can't statically export route handlers, so app/api is moved aside
// for the export; Pages Functions in ./functions serve /api/* instead.
import { execSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const api = "app/api";
const parked = "app/_api_parked";
if (existsSync(parked)) renameSync(parked, api); // recover from an interrupted run
renameSync(api, parked);
try {
  execSync("npm run gen && next build", { stdio: "inherit", env: { ...process.env, STATIC_EXPORT: "1" } });
} finally {
  renameSync(parked, api);
}
