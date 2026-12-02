"use client";

import { ErrorScreen } from "@/components/ui/error-screen";

/** Une page a planté. Le reste du site continue. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
