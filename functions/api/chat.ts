// Cloudflare Pages Function: POST /api/chat (same handler as the Next.js route).
import { handleChat } from "../../lib/chat-core";

interface Ctx {
  request: Request;
  env: Record<string, string | undefined>;
}

export const onRequestPost = ({ request, env }: Ctx) => handleChat(request, env);
