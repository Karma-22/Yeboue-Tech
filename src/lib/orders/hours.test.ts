import { describe, expect, it } from "vitest";
import { closedNow, closedText, describeSchedule, isOpenAt, nextOpening, readSchedule, whenText, type WeekSchedule } from "./hours";

// Le lundi 30 novembre 2026, à Abidjan (heure universelle).
const MON = (time: string) => Date.parse(`2026-11-30T${time}:00Z`);
const TUE = (time: string) => Date.parse(`2026-12-01T${time}:00Z`);
const SAT = (time: string) => Date.parse(`2026-12-05T${time}:00Z`);
const SUN = (time: string) => Date.parse(`2026-12-06T${time}:00Z`);

const week = (slot: { open: string; close: string } | null, overrides: Record<number, { open: string; close: string } | null> = {}): WeekSchedule => ({
  days: Array.from({ length: 7 }, (_, index) => (index in overrides ? overrides[index] : slot)),
});

describe("les horaires de commande", () => {
  const usual = week({ open: "11:00", close: "23:00" }, { 5: { open: "12:00", close: "02:00" }, 6: null });

  it("sans horaires, c'est toujours ouvert", () => {
    expect(isOpenAt(null, MON("03:00"))).toBe(true);
  });

  it("ouvre et ferme à l'heure dite", () => {
    expect(isOpenAt(usual, MON("10:59"))).toBe(false);
    expect(isOpenAt(usual, MON("11:00"))).toBe(true);
    expect(isOpenAt(usual, MON("22:59"))).toBe(true);
    expect(isOpenAt(usual, MON("23:00"))).toBe(false);
  });

  it("un samedi qui finit à 2 h reste ouvert après minuit, même le dimanche, jour de fermeture", () => {
    expect(isOpenAt(usual, SUN("01:30"))).toBe(true);
    expect(isOpenAt(usual, SUN("02:00"))).toBe(false);
    expect(isOpenAt(usual, SAT("11:30"))).toBe(false);
  });

  it("trouve la prochaine ouverture, en sautant les jours fermés", () => {
    expect(nextOpening(usual, MON("08:00"))).toBe(MON("11:00"));
    expect(nextOpening(usual, MON("23:30"))).toBe(TUE("11:00"));
    expect(nextOpening(usual, SUN("12:00"))).toBe(Date.parse("2026-12-07T11:00:00Z"));
    expect(nextOpening(week(null), MON("12:00"))).toBeNull();
  });

  it("ouvert jour et nuit : de minuit à minuit", () => {
    expect(isOpenAt(week({ open: "00:00", close: "00:00" }), MON("03:00"))).toBe(true);
  });

  it("la pause l'emporte sur les horaires, et finit toute seule", () => {
    const paused = { schedule: usual, pausedUntil: MON("12:30") };
    expect(closedNow(paused, MON("12:00"))).toEqual({ reason: "pause", until: MON("12:30") });
    expect(closedNow(paused, MON("12:30"))).toBeNull();
    expect(closedNow({ pausedUntil: MON("12:00") + 365 * 86_400_000 }, MON("12:00"))).toEqual({ reason: "pause", until: null });
    expect(closedNow({ schedule: usual }, MON("23:30"))).toEqual({ reason: "hours", until: TUE("11:00") });
  });

  it("dit quand cela reprend, en mots simples", () => {
    expect(whenText(MON("18:00"), MON("12:00"))).toBe("à 18 h");
    expect(whenText(TUE("11:30"), MON("23:30"))).toBe("demain à 11 h 30");
    expect(whenText(SAT("12:00"), MON("12:00"))).toBe("samedi à 12 h");
    expect(whenText(TUE("11:00"), MON("23:30"), "en")).toBe("tomorrow at 11:00");
    expect(closedText({ reason: "hours", until: TUE("11:00") }, MON("23:30"))).toBe("Nous sommes fermés. Les commandes ouvrent demain à 11 h.");
    expect(closedText({ reason: "pause", until: null }, MON("12:00"))).toBe("Les commandes sont en pause pour le moment.");
  });

  it("écrit la semaine en une ligne, en regroupant les jours pareils", () => {
    expect(describeSchedule(usual)).toBe("lun.–ven. : 11 h – 23 h · sam. : 12 h – 2 h · dim. : fermé");
    expect(describeSchedule(week({ open: "07:30", close: "22:00" }))).toBe("Tous les jours : 7 h 30 – 22 h");
  });

  it("refuse une semaine mal formée", () => {
    expect(readSchedule(usual)).toEqual(usual);
    expect(readSchedule({ days: [] })).toBeNull();
    expect(readSchedule(week(null))).toBeNull();
    expect(readSchedule(week({ open: "25:00", close: "23:00" }, { 0: { open: "11:00", close: "23:00" } }))?.days[1]).toBeNull();
    expect(readSchedule("lundi")).toBeNull();
  });
});
