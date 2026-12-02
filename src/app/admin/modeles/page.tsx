import type { Metadata } from "next";
import Image from "next/image";
import { setTemplateHidden } from "@/app/admin/modeles/actions";
import { ActionButton } from "@/components/dashboard/controls";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { TEMPLATE_IDS, TEMPLATES } from "@/config/templates";
import { loadRows } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/admin";
import { loadRawSettings } from "@/lib/db/settings";
import { readSettings } from "@/lib/settings/types";

export const metadata: Metadata = { title: "Modèles" };

export default async function TemplatesPage() {
  await requireAdmin("templates");
  const [{ clients }, raw] = await Promise.all([loadRows(), loadRawSettings()]);
  const { hiddenTemplates } = readSettings(raw);
  const used = (id: string) => clients.filter(({ establishment }) => establishment.template === id).length;
  return (
    <>
      <PageHeader
        title="Modèles"
        description={`${TEMPLATE_IDS.length - hiddenTemplates.length} proposés sur ${TEMPLATE_IDS.length}. Un modèle caché n'est plus proposé ; les pages qui l'utilisent déjà le gardent.`}
      />
      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {TEMPLATE_IDS.map((id) => {
          const hidden = hiddenTemplates.includes(id);
          const count = used(id);
          return (
            <li key={id} className="flex flex-col rounded-lg border border-line bg-surface-raised p-3">
              <a href={`/apercu/${id}`} target="_blank" rel="noopener" className="relative block aspect-[3/4] overflow-hidden rounded-md bg-surface-sunken">
                <Image src={`/modeles/${id}.webp`} alt={`Voir le modèle ${TEMPLATES[id].name}`} fill sizes="(min-width: 1024px) 14rem, 45vw" className={hidden ? "object-cover object-top opacity-40" : "object-cover object-top"} />
              </a>
              <p className="mt-3 flex items-center justify-between gap-2 font-display font-bold">
                {TEMPLATES[id].name}
                {hidden && <Badge tone="warning">Caché</Badge>}
              </p>
              <p className="mb-3 text-sm text-fg-muted">{count === 0 ? "Personne ne l'utilise" : `${count} établissement${count > 1 ? "s" : ""}`}</p>
              <div className="mt-auto">
                <ActionButton variant="outline" size="sm" action={setTemplateHidden.bind(null, id, !hidden)}>
                  {hidden ? "Le proposer" : "Le cacher"}
                </ActionButton>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
