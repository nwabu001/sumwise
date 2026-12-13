import { handleConfig } from "@/lib/chat-core";

export const dynamic = "force-dynamic";

export function GET() {
  return handleConfig(process.env);
}
