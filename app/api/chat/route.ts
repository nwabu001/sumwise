import { handleChat } from "@/lib/chat-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return handleChat(req, process.env);
}
