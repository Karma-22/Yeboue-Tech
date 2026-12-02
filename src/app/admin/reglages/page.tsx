import type { Metadata } from "next";
import { renewInviteLink, saveContact, saveMaintenance, saveNotice, saveOpening, savePrices } from "@/app/admin/reglages/actions";
import { Fold } from "@/components/admin/parts";
import { QuickForm } from "@/components/admin/quick-form";
import { ActionButton, CopyButton } from "@/components/dashboard/controls";
import { PageHeader, Section } from "@/components/dashboard/page-header";
import { site } from "@/config/site";
import { newsAddress } from "@/lib/admin/notify";
import { requireAdmin } from "@/lib/auth/admin";
import { loadRawSettings } from "@/lib/db/settings";
import { PAY_LABELS, PAY_METHODS, readSettings, SOCIAL_LABELS, SOCIALS } from "@/lib/settings/types";
import { csvDay } from "@/lib/utils/csv";
import { formatPhone } from "@/lib/utils/phone";

export const metadata: Metadata = { title: "Réglages" };

const local = (digits: string) => (digits ? formatPhone(digits).replace(/^\+225\s/, "") : "");

export default async function SettingsPage() {
  await requireAdmin("settings");
  // Lus dans la base, et non dans le cache : on montre ce qui est vraiment enregistré.
  const settings = readSettings(await loadRawSettings());
  const address = await newsAddress();
  const inviteUrl = settings.inviteCode ? `${site.url}/acces/${settings.inviteCode}` : "";

  return (
    <>
      <PageHeader title="Réglages" description="Tout ce qui se change sans toucher au code. Chaque changement est inscrit au journal, avec l'ancienne valeur." />
      <div className="grid gap-6">
        <Section
          title="Ouverture du site"
          description="Avec une date, les restaurants qui s'inscrivent avant préparent leur page, mais leurs jours gratuits ne commencent que ce jour-là. Si vous changez la date, leurs essais suivent."
        >
          <QuickForm
            action={saveOpening}
            columns={2}
            submit="Enregistrer"
            fields={[
              { name: "openingAt", label: "Jour de l'ouverture officielle", kind: "date", value: csvDay(settings.openingAt), optional: true, hint: "Vide : le site est ouvert, l'essai commence tout de suite." },
              {
                name: "signups",
                label: "Qui peut s'inscrire",
                kind: "select",
                value: settings.signups,
                options: [["open", "Tout le monde"], ["invite", "Seulement avec le lien d'invitation"], ["closed", "Personne pour l'instant"]],
              },
            ]}
          />
          {inviteUrl && settings.signups === "invite" && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="text-sm font-semibold">Le lien d&apos;invitation</p>
              <p className="mt-2 rounded-md bg-surface-sunken px-4 py-3 text-sm break-all">{inviteUrl}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={inviteUrl} label="Copier le lien" />
                <ActionButton variant="ghost" size="sm" action={renewInviteLink} confirm="Refaire le lien ? L'ancien ne marchera plus.">
                  Refaire le lien
                </ActionButton>
              </div>
            </div>
          )}
        </Section>

        <Section title="Être prévenu" description={`À chaque inscription, restaurant en ligne, paiement annoncé ou demande d'aide. ${address ? `Aujourd'hui, les messages vont à ${address}.` : ""}`}>
          <QuickForm
            action={saveNotice}
            submit="Enregistrer"
            fields={[
              { name: "notify", label: "Me prévenir", kind: "checkbox", value: settings.notify ? "on" : "" },
              { name: "notifyEmail", label: "À une autre adresse", kind: "email", value: settings.notifyEmail, optional: true, hint: "Vide : celle de votre compte." },
            ]}
          />
        </Section>

        <Section title="Prix et délais" description="Les nouveaux prix s'affichent partout aussitôt. Ils ne changent pas ce qui est déjà payé.">
          <QuickForm
            action={savePrices}
            columns={2}
            submit="Enregistrer"
            confirm="Enregistrer ces prix et ces délais ? Ils s'appliquent tout de suite, sur le site et chez tous les restaurants."
            fields={[
              { name: "menu", label: "Offre Menu, par mois (F CFA)", kind: "number", value: String(settings.prices.menu) },
              { name: "menu_orders", label: "Offre Menu + Commande, par mois", kind: "number", value: String(settings.prices.menu_orders) },
              { name: "menuSeats", label: "Accès d'équipe, offre Menu", kind: "number", value: String(settings.seats.menu) },
              { name: "ordersSeats", label: "Accès d'équipe, offre Menu + Commande", kind: "number", value: String(settings.seats.menu_orders) },
              { name: "m3", label: "Remise sur 3 mois, en %", kind: "number", value: String(settings.discounts.m3) },
              { name: "m6", label: "Remise sur 6 mois, en %", kind: "number", value: String(settings.discounts.m6) },
              { name: "m12", label: "Remise sur 12 mois, en %", kind: "number", value: String(settings.discounts.m12) },
              { name: "trialDays", label: "Essai gratuit, en jours", kind: "number", value: String(settings.trialDays) },
              { name: "graceDays", label: "Après la fin : jours où rien ne change", kind: "number", value: String(settings.graceDays) },
              { name: "limitedDays", label: "Puis : jours où la carte reste, sans commande", kind: "number", value: String(settings.limitedDays), hint: "Ensuite, la page est hors ligne." },
            ]}
          />
        </Section>

        <Section title="Numéros et réseaux" description="Le numéro WhatsApp du site, ceux qui reçoivent l'argent, et vos pages. Un moyen de paiement sans numéro n'est pas proposé aux gérants.">
          <QuickForm
            action={saveContact}
            columns={2}
            submit="Enregistrer"
            fields={[
              { name: "whatsapp", label: "WhatsApp du site", kind: "tel", value: local(settings.whatsapp), optional: true, hint: `Vide : ${site.contact.phoneDisplay}.`, wide: true },
              ...PAY_METHODS.map((method) => ({ name: method, label: `Recevoir par ${PAY_LABELS[method]}`, kind: "tel" as const, value: local(settings.payTo[method]), optional: true })),
              ...SOCIALS.map((id) => ({ name: id, label: SOCIAL_LABELS[id], value: settings.social[id], optional: true, placeholder: "https://" })),
            ]}
          />
        </Section>

        <Section title="En travaux" description="Les gérants ne peuvent plus rien modifier, et personne ne crée de restaurant. Les cartes restent en ligne et les commandes continuent.">
          <Fold title={settings.maintenance ? "Le site est en travaux" : "Mettre le site en travaux"} open={settings.maintenance}>
            <QuickForm
              action={saveMaintenance}
              submit="Enregistrer"
              variant="outline"
              fields={[
                { name: "maintenance", label: "Le site est en travaux", kind: "checkbox", value: settings.maintenance ? "on" : "" },
                { name: "maintenanceMessage", label: "Ce que lisent les gérants", kind: "textarea", value: settings.maintenanceMessage, rows: 2 },
              ]}
            />
          </Fold>
        </Section>
      </div>
    </>
  );
}
