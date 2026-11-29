import { NextResponse } from "next/server";
import { emailHealth } from "@/lib/email/health";

export const dynamic = "force-dynamic";

/** L'état du site, et celui des e-mails en un mot (ARCHITECTURE.md §3.1 bis). */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    email: await emailHealth(),
  });
}
