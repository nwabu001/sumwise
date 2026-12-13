// Cloudflare Pages Function: GET /api/config (same handler as the Next.js route).
import { handleConfig } from "../../lib/chat-core";

interface Ctx {
  env: Record<string, string | undefined>;
}

export const onRequestGet = ({ env }: Ctx) => handleConfig(env);
