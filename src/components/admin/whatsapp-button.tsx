"use client";

import { useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { markContacted } from "@/app/admin/prospects/actions";
import { buttonStyles } from "@/components/ui/button";

/** Ouvre WhatsApp sur ce prospect, le message déjà écrit, et note qu'il a été contacté. */
export function WhatsappButton({ id, href }: { id: string; href: string }) {
  const [, start] = useTransition();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => start(async () => void (await markContacted(id)))}
      className={buttonStyles({ variant: "secondary", size: "sm" })}
    >
      <MessageCircle aria-hidden="true" className="size-4" />
      WhatsApp
    </a>
  );
}
