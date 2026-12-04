import { describe, expect, it } from "vitest";
import { ADMIN_RIGHTS, adminCan, roleOfClaims, TEAM_ROLES } from "@/lib/auth/admin-roles";
import { isClosedSession, sessionsCutoff } from "@/lib/auth/cutoff";
import { durationDiscount, promoProblem, quote } from "@/lib/billing/quote";
import { extendPeriod, startTrial, subscriptionState } from "@/lib/billing/subscription";
import { TEST_STATES, testSubscription } from "@/lib/billing/test-states";
import { PLANS, TRIAL } from "@/config/plans";
import { TEMPLATE_IDS } from "@/config/templates";
import { catalogOf, contactOf, DEFAULT_CATALOG, DEFAULT_SETTINGS, readSettings } from "@/lib/settings/types";
import { toCsv } from "@/lib/utils/csv";
import { cleanMessage, cleanPath } from "@/lib/utils/error-text";
import { differences } from "./differences";
import { readProspectLines } from "./prospect-lines";
import { prospectText } from "./prospect-text";
import { byWeek, funnel, mondayOf, top } from "./stats";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 1, 12);

describe("les droits dans l'administration", () => {
  it("le fondateur peut tout", () => {
    for (const right of ADMIN_RIGHTS) expect(adminCan("founder", right)).toBe(true);
  });

  it("un collaborateur ne touche jamais aux réglages, à la sécurité ni à l'effacement", () => {
    for (const role of TEAM_ROLES) {
      for (const right of ["settings", "security", "establishments.delete", "accounts.edit", "health", "journal"] as const) {
        expect(adminCan(role, right), `${role} ${right}`).toBe(false);
      }
    }
  });

  it("seul le comptable touche à l'argent, et il ne lit pas les comptes", () => {
    expect(TEAM_ROLES.filter((role) => adminCan(role, "payments.edit"))).toEqual(["accounting"]);
    expect(adminCan("accounting", "accounts.view")).toBe(false);
    expect(adminCan("sales", "establishments.open")).toBe(false);
  });

  it("le rôle vient des marques du compte, celle du fondateur d'abord", () => {
    expect(roleOfClaims(undefined)).toBeNull();
    expect(roleOfClaims({ superAdmin: false })).toBeNull();
    expect(roleOfClaims({ superAdmin: "true" })).toBeNull();
    expect(roleOfClaims({ adminRole: "founder" })).toBeNull();
    expect(roleOfClaims({ adminRole: "sales" })).toBe("sales");
    expect(roleOfClaims({ superAdmin: true, adminRole: "sales" })).toBe("founder");
  });
});

describe("fermer les connexions d'un compte", () => {
  it("ferme aussi une connexion ouverte dans la même seconde, juste avant", () => {
    const login = Date.UTC(2026, 11, 3, 16, 11, 51, 400);
    const cutoff = sessionsCutoff(login + 500);
    expect(isClosedSession(cutoff, Math.floor(login / 1000))).toBe(true);
  });

  it("laisse passer la connexion suivante, une seconde plus tard", () => {
    const cutoff = sessionsCutoff(Date.UTC(2026, 11, 3, 16, 11, 52, 0));
    expect(isClosedSession(cutoff, Date.UTC(2026, 11, 3, 16, 11, 53) / 1000)).toBe(false);
    expect(isClosedSession(undefined, 0)).toBe(false);
  });
});

describe("les réglages du site", () => {
  it("sans rien dans la base, ce sont les valeurs de départ", () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_CATALOG.plans).toEqual(PLANS);
    expect(DEFAULT_CATALOG.trialDays).toBe(TRIAL.days);
  });

  it("une valeur abîmée laisse la place à celle de départ, sans toucher aux autres", () => {
    const read = readSettings({ trialDays: "beaucoup", prices: { menu: -5, menu_orders: 3 }, graceDays: 9, signups: "oui", openingAt: 12 });
    expect(read.trialDays).toBe(DEFAULT_SETTINGS.trialDays);
    expect(read.prices).toEqual(DEFAULT_SETTINGS.prices);
    expect(read.signups).toBe("open");
    expect(read.graceDays).toBe(9);
    expect(read.openingAt).toBe(12);
  });

  it("il reste toujours un modèle à choisir", () => {
    expect(readSettings({ hiddenTemplates: [...TEMPLATE_IDS] }).hiddenTemplates).toEqual([]);
    expect(readSettings({ hiddenTemplates: ["braise", "inconnu"] }).hiddenTemplates).toEqual(["braise"]);
  });

  it("le numéro des réglages remplace celui du code", () => {
    expect(contactOf({ whatsapp: "2250700000000" })).toEqual({ whatsapp: "2250700000000", phone: "+2250700000000", display: "+225 07 00 00 00 00" });
    expect(contactOf({ whatsapp: "" }).whatsapp).not.toBe("");
  });

  it("le journal ne garde que ce qui a changé", () => {
    expect(differences({ a: 1, b: { c: 2, d: 3 } }, { a: 1, b: { c: 2, d: 4 } })).toEqual({ before: "b.d : 3", after: "b.d : 4" });
    expect(differences({ date: null }, { date: 5 })).toEqual({ before: "date : aucun", after: "date : 5" });
  });
});

describe("le prix à payer", () => {
  const catalog = catalogOf({ ...DEFAULT_SETTINGS, prices: { menu: 10_000, menu_orders: 25_000 }, discounts: { m3: 5, m6: 10, m12: 20 } });

  it("un mois se paie plein tarif", () => {
    expect(quote(catalog, "menu", 1)).toEqual({ list: 10_000, off: 0, total: 10_000, percent: 0 });
  });

  it("la remise est celle du plus grand palier atteint", () => {
    expect([1, 2, 3, 5, 6, 11, 12, 24].map((months) => durationDiscount(catalog.discounts, months))).toEqual([0, 0, 5, 5, 10, 10, 20, 20]);
    expect(quote(catalog, "menu_orders", 12)).toEqual({ list: 300_000, off: 60_000, total: 240_000, percent: 20 });
  });

  it("le code promo s'applique après la remise de durée", () => {
    expect(quote(catalog, "menu", 12, { percent: 10 }).total).toBe(86_400);
  });

  it("jamais négatif, toujours un multiple de 5 francs", () => {
    expect(quote(catalog, "menu", 1, { percent: 100 }).total).toBe(0);
    for (let percent = 0; percent <= 100; percent += 1) expect(quote(catalog, "menu_orders", 3, { percent }).total % 5).toBe(0);
  });

  it("un code refuse de servir s'il est inconnu, arrêté, expiré ou épuisé", () => {
    const promo = { id: "A", percent: 10, note: "", maxUses: 2, uses: 1, endsAt: NOW + DAY, active: true, createdAt: 0 };
    expect(promoProblem(promo, NOW)).toBeNull();
    expect(promoProblem(null, NOW)).toBe("unknown");
    expect(promoProblem({ ...promo, active: false }, NOW)).toBe("inactive");
    expect(promoProblem({ ...promo, endsAt: NOW - 1 }, NOW)).toBe("expired");
    expect(promoProblem({ ...promo, uses: 2 }, NOW)).toBe("used-up");
    expect(promoProblem({ ...promo, endsAt: null }, NOW)).toBeNull();
  });
});

describe("l'essai avant l'ouverture officielle", () => {
  it("commence le jour de l'ouverture, pas le jour de l'inscription", () => {
    const opening = NOW + 20 * DAY;
    const trial = startTrial("menu", NOW, { trialDays: 14, openingAt: opening });
    expect(trial.trialEndsAt).toBe(opening + 14 * DAY);
    expect(trial.early).toBe(true);
    expect(subscriptionState(trial, opening + 13 * DAY)).toBe("trial");
  });

  it("une fois le site ouvert, commence tout de suite", () => {
    const trial = startTrial("menu", NOW, { trialDays: 7, openingAt: NOW - DAY });
    expect(trial).toEqual({ plan: "menu", trialEndsAt: NOW + 7 * DAY, periodEndsAt: null, suspended: false });
  });

  it("payer efface « offert » et « inscrit en avance »", () => {
    const paid = extendPeriod({ plan: "menu", trialEndsAt: NOW, periodEndsAt: null, suspended: true, early: true, offered: true }, "menu_orders", 1, NOW);
    expect(paid.offered).toBeUndefined();
    expect(paid.early).toBeUndefined();
    expect(paid.suspended).toBe(false);
  });

  it("les délais des réglages s'appliquent", () => {
    const trial = startTrial("menu", NOW, { trialDays: 1 });
    expect(subscriptionState(trial, NOW + 3 * DAY, { graceDays: 1, limitedDays: 5 })).toBe("limited");
    expect(subscriptionState(trial, NOW + 3 * DAY, { graceDays: 10, limitedDays: 5 })).toBe("grace");
  });
});

describe("la machine à remonter le temps du mode test", () => {
  const expected = { "trial-first": "trial", "trial-last": "trial", active: "active", "active-last": "active", grace: "grace", limited: "limited", offline: "offline", suspended: "suspended" };

  it.each(TEST_STATES.map((state) => state.id))("%s met bien l'abonnement dans cet état", (state) => {
    for (const catalog of [DEFAULT_CATALOG, { trialDays: 3, graceDays: 2, limitedDays: 4 }]) {
      expect(subscriptionState(testSubscription(state, "menu_orders", NOW, catalog), NOW, catalog)).toBe(expected[state]);
    }
  });
});

describe("une liste de prospects collée", () => {
  it("reconnaît le numéro où qu'il soit, et sépare par point-virgule, tabulation ou barre", () => {
    const { list, unreadable } = readProspectLines("Chez Ali ; Cocody ; M. Ali ; 07 01 02 03 04\n+225 05 00 00 00 00\tLe Jardin\tPlateau\n\n ; ; \nMaquis | Yopougon\r\n");
    expect(list).toEqual([
      { name: "Chez Ali", district: "Cocody", contact: "M. Ali", phone: "2250701020304", note: "" },
      { name: "Le Jardin", district: "Plateau", contact: "", phone: "2250500000000", note: "" },
      { name: "Maquis", district: "Yopougon", contact: "", phone: "", note: "" },
    ]);
    expect(unreadable).toBe(1);
  });

  it("écrit le message au bon nom", () => {
    expect(prospectText("Bonjour {nom}, voici {lien}. {nom} ?", { name: "Chez Ali", contact: "M. Ali" }, "https://x")).toBe("Bonjour M. Ali, voici https://x. M. Ali ?");
    expect(prospectText("{nom}", { name: "Chez Ali", contact: "" }, "")).toBe("Chez Ali");
  });
});

describe("les statistiques", () => {
  it("range chaque inscription dans sa semaine, du lundi au dimanche", () => {
    // Le 1er décembre 2026 est un mardi.
    expect(new Date(mondayOf(NOW)).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    const weeks = byWeek([Date.UTC(2026, 10, 30), NOW, Date.UTC(2026, 10, 29, 23, 59), Date.UTC(2026, 5, 1)], NOW, 2);
    expect(weeks.map((week) => week.value)).toEqual([1, 2]);
    expect(weeks[1].label).toBe("sem. du 30/11");
  });

  it("l'entonnoir ne compte que ceux qui ont passé l'étape d'avant", () => {
    const paying = { plan: "menu" as const, trialEndsAt: 0, periodEndsAt: NOW + DAY, suspended: false };
    const row = (id: string, ownerId: string, state: "none" | "trial" | "active", subscription: typeof paying | null) => ({ establishment: { id, ownerId, subscription }, panel: { state } });
    const steps = funnel(
      [{ id: "u1" }, { id: "u2" }, { id: "u3" }],
      [row("a", "u1", "active", paying), row("b", "u2", "none", null), row("c", "u1", "active", { ...paying, offered: true } as typeof paying)],
      { a: { firstDay: "2026-11-30", lastOrderAt: 1 }, b: { firstDay: "2026-11-30", lastOrderAt: 1 }, c: { firstDay: null, lastOrderAt: null } },
    );
    expect(steps.map((step) => step.count)).toEqual([3, 2, 2, 1, 1, 1]);
  });

  it("compte les valeurs les plus fréquentes", () => {
    expect(top(["Cocody", "Plateau", "Cocody", ""], 5)).toEqual([{ label: "Cocody", count: 2 }, { label: "Plateau", count: 1 }]);
  });
});

describe("le tableur", () => {
  it("protège les guillemets, les points-virgules et les formules", () => {
    const csv = toCsv(["A", "B"], [["a;b", 'dit "oui"'], ["=1+1", 12], ["+225", "x"]]);
    expect(csv.split("\r\n").slice(1, 4)).toEqual(['"a;b";"dit ""oui"""', "'=1+1;12", "'+225;x"]);
  });
});

describe("ce qu'on garde d'une erreur", () => {
  it("rien de personnel : ni e-mail, ni numéro, ni code de table", () => {
    const message = cleanMessage("Échec pour awa@exemple.ci au +225 07 00 00 00 00 jeton abcdefghijklmnopqrstuvwxyz0123\nau fichier x");
    expect(message).toBe("Échec pour (e-mail) au (numéro) jeton (code)");
    expect(cleanPath("/le-palmier/t/12-k3f9x2?lang=en")).toBe("/le-palmier/t/(…)");
    expect(cleanPath("/invitation/AbCd")).toBe("/invitation/(…)");
    expect(cleanPath("/app/8Fk2mQ9zL0pXw3RtYb7c/menu")).toBe("/app/(…)/menu");
  });
});
