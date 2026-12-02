"use client";

import { ErrorScreen } from "@/components/ui/error-screen";
import "./globals.css";

/** Le cadre du site lui-même a planté : cette page le remplace entièrement. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="fr">
      <body>
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
