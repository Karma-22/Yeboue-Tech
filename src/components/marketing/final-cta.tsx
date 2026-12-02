import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SIGNUP_PATH } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { getSettings } from "@/lib/settings/load";
import { contactOf } from "@/lib/settings/types";
import { cn } from "@/lib/utils/cn";

/** Le dernier appel, en bas de chaque page du site vitrine. */
export async function FinalCta({ dict }: { dict: Dictionary }) {
  const contact = contactOf(await getSettings());
  return (
    <section data-theme="dark" className="relative isolate overflow-hidden bg-surface">
      {/* Les repères aux angles, comme sur un QR Code. */}
      <LogoMark aria-hidden="true" className="absolute -top-16 -left-16 -z-10 size-56 opacity-25 sm:size-72" />
      <LogoMark
        aria-hidden="true"
        className="absolute -right-16 -bottom-16 -z-10 size-56 opacity-25 sm:size-72"
      />
      <Container className="py-24 text-center sm:py-32">
        <h2 data-reveal className="type-display-1 mx-auto max-w-4xl">
          {dict.cta.title}
        </h2>
        <p data-reveal className="type-lead mx-auto mt-6 max-w-xl text-fg-muted">
          {dict.cta.text}
        </p>
        <div data-reveal className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href={SIGNUP_PATH} className={buttonStyles({ size: "lg" })}>
            {dict.cta.primary}
          </Link>
          <a
            href={`tel:${contact.phone}`}
            className={cn(buttonStyles({ variant: "outline", size: "lg" }), "tabular-nums")}
          >
            {dict.cta.call} {contact.display}
          </a>
        </div>
      </Container>
    </section>
  );
}
