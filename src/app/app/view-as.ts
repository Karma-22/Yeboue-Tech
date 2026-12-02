"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/admin";
import { VIEW_AS_COOKIE } from "@/lib/auth/session";
import { getEstablishment } from "@/lib/db/establishments";

/** Quitte le rôle essayé, et revient à l'administration. Sans droit particulier : on ne fait que rendre ce qu'on avait pris. */
export async function stopViewAs(establishmentId: string): Promise<void> {
  (await cookies()).delete(VIEW_AS_COOKIE);
  if (!(await getAdmin())) redirect("/app");
  const establishment = await getEstablishment(establishmentId);
  redirect(establishment?.test ? `/admin/test/${establishmentId}` : `/admin/etablissements/${establishmentId}`);
}
