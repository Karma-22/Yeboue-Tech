import "server-only";

import type { Admin } from "@/lib/auth/admin";
import { logAdminAction } from "@/lib/db/admin";

interface Trace {
  action: string;
  targetId: string;
  details: string;
  before?: string;
  after?: string;
}

/** Inscrit au journal ce que cette personne vient de faire. À appeler dans chaque action d'administration. */
export async function trace(admin: Admin, { before, after, ...entry }: Trace): Promise<void> {
  await logAdminAction({
    adminId: admin.session.userId,
    adminName: admin.name,
    ...entry,
    // Rien n'a changé : pas d'avant ni d'après à montrer.
    ...(before !== undefined && after !== undefined && before !== after ? { before, after } : {}),
  });
}
