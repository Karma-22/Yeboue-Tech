import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings/load";

/** Le lien d'invitation, quand les inscriptions sont sur invitation : il retient le code, puis ouvre l'inscription. */
export async function GET(request: Request, { params }: RouteContext<"/acces/[code]">) {
  const { code } = await params;
  const response = NextResponse.redirect(new URL("/inscription", request.url));
  const { inviteCode } = await getSettings();
  if (inviteCode && code === inviteCode) {
    response.cookies.set("acces", code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  }
  return response;
}
