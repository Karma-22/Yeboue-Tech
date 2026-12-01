import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PALETTES } from "@/config/palettes";
import { FONT_GROUPS, FONT_IDS, FONT_WIDTHS, FONTS, fontFiles, specimenFile } from "@/config/fonts";
import { ACCENT_PRESETS, TEMPLATE_IDS, TEMPLATES } from "@/config/templates";
import { contrast, isHexColor, mix } from "@/lib/utils/color";
import { appearanceSchema } from "@/lib/validation/forms";
import { fit } from "@/templates/kit/text";
import { decodeTheme, parseTheme, themeSchema } from "./schema";
import { computeTheme, legible, themeStyle } from "./style";
import { EMPTY_THEME, encodeTheme, isEmptyTheme, type PageTheme } from "./types";

const COLORS = ["#000000", "#FFFFFF", "#808080", "#767676", "#F2622E", "#FFE600", "#00E5FF", "#14213D", "#7A2E63", "#2E7D4F", "#FF0000", "#0000FF"];
const FULL: PageTheme = {
  colors: { banner: "#0B1016", page: "#101820", card: "#1C2733", text: "#F5EBD3", second: "#39C0ED" },
  gradients: { page: { colors: ["#101820", "#3A1C71"], angle: 160 }, banner: null, button: { colors: ["#F2622E", "#F2B705", "#D7263D"], angle: 90 } },
  fonts: { title: "pacifico", text: "lora" },
};

/** Les couleurs d'un fond calculé : une seule, ou celles que traverse un dégradé. */
function ground(fill: string): string[] {
  const stops = fill.match(/#[0-9A-F]{6}/gi) ?? [];
  return stops.flatMap((stop, index) => (index === 0 ? [stop] : [0.75, 0.5, 0.25, 0].map((share) => mix(stops[index - 1], stop, share))));
}
const worst = (ink: string, fill: string) => Math.min(...ground(fill).map((color) => contrast(ink, color)));

describe("le garde-fou de lisibilité", () => {
  it("garde un texte lisible quelles que soient les couleurs choisies", () => {
    for (const page of COLORS) {
      for (const text of COLORS) {
        for (const accent of ["#F2622E", "#FFE600", "#14213D"]) {
          const theme: PageTheme = { ...EMPTY_THEME, colors: { banner: page, page, card: text, text, second: page } };
          const vars = themeStyle("braise", accent, theme);
          for (const [ink, fill] of [
            ["--page-ink", "--page-fill"], ["--page-muted", "--page-fill"], ["--page-brand", "--page-fill"],
            ["--card-ink", "--card"], ["--card-muted", "--card"], ["--card-brand", "--card"],
            ["--banner-ink", "--banner-fill"], ["--banner-muted", "--banner-fill"], ["--banner-brand", "--banner-fill"],
            ["--button-ink", "--button-fill"], ["--second-ink", "--second"], ["--fg", "--surface-raised"],
          ]) {
            expect(worst(vars[ink], vars[fill]), `${ink} sur ${fill} : fond ${page}, texte ${text}`).toBeGreaterThanOrEqual(4.45);
          }
        }
      }
    }
  });

  it("garde un texte lisible sur n'importe quel dégradé, même du noir au blanc", () => {
    for (const from of COLORS) {
      for (const to of COLORS) {
        const gradient = { colors: [from, "#808080", to], angle: 90 };
        const theme: PageTheme = { ...EMPTY_THEME, gradients: { page: gradient, banner: gradient, button: gradient } };
        const vars = themeStyle("braise", "#F2622E", theme);
        for (const part of ["page", "banner", "button"]) {
          expect(worst(vars[`--${part}-ink`], vars[`--${part}-fill`]), `${part} : ${from} → ${to}`).toBeGreaterThanOrEqual(4.45);
        }
      }
    }
  });

  it("ne touche à rien quand le choix se lit déjà", () => {
    expect(legible(["#FAF6EF"], "#14213D")).toEqual({ stops: ["#FAF6EF"], ink: "#14213D", changed: null });
    expect(computeTheme("braise", "#F2622E", { ...EMPTY_THEME, colors: { banner: "#1F1512", page: "#FFF6EC", card: "#FFFFFF", text: "#2A1710", second: "#F2B705" } }).notices).toEqual([]);
  });

  it("dit au gérant ce qui a été ajusté", () => {
    const pale = computeTheme("braise", "#F2622E", { ...EMPTY_THEME, colors: { banner: "#1F1512", page: "#FFFFFF", card: "#000000", text: "#EEEEEE", second: "#F2B705" } });
    expect(pale.notices).toEqual(["text-page"]);
    const wide = computeTheme("braise", "#F2622E", { ...EMPTY_THEME, gradients: { ...EMPTY_THEME.gradients, page: { colors: ["#000000", "#FFFFFF"], angle: 0 } } });
    expect(wide.notices).toContain("gradient-page");
  });
});

describe("les couleurs d'une page", () => {
  it("tous les modèles ont leur palette : on peut tout y changer", () => {
    for (const id of TEMPLATE_IDS) expect(TEMPLATES[id].palette, id).toBeTypeOf("function");
  });

  it("la couleur principale change les boutons de chaque modèle, et les fonds de Braise", () => {
    for (const id of TEMPLATE_IDS) {
      const [orange, blue] = ["#F2622E", "#3D4EAC"].map((accent) => themeStyle(id, accent, null));
      expect(orange["--button-fill"], id).not.toBe(blue["--button-fill"]);
    }
    const [orange, blue] = ["#F2622E", "#3D4EAC"].map((accent) => themeStyle("braise", accent, null));
    for (const name of ["--page-fill", "--banner-fill", "--card-ink"]) expect(orange[name], name).not.toBe(blue[name]);
  });

  it("les couleurs du gérant passent avant celles du modèle, sur tous les modèles", () => {
    for (const id of TEMPLATE_IDS) {
      const vars = themeStyle(id, "#F2622E", { ...EMPTY_THEME, colors: FULL.colors });
      expect([vars["--page"], vars["--card"], vars["--banner"], vars["--second"], vars["--page-ink"]], id).toEqual([FULL.colors!.page, FULL.colors!.card, FULL.colors!.banner, FULL.colors!.second, FULL.colors!.text]);
    }
  });

  it("chaque modèle reste lisible avec chaque couleur principale proposée", () => {
    for (const id of TEMPLATE_IDS) {
      for (const { name, value } of ACCENT_PRESETS) {
        const vars = themeStyle(id, value, null);
        for (const [ink, fill] of [["--page-ink", "--page-fill"], ["--page-muted", "--page-fill"], ["--page-brand", "--page-fill"], ["--card-ink", "--card"], ["--card-muted", "--card"], ["--card-brand", "--card"], ["--banner-ink", "--banner-fill"], ["--banner-muted", "--banner-fill"], ["--banner-brand", "--banner-fill"], ["--button-ink", "--button-fill"], ["--second-ink", "--second"]]) {
          expect(worst(vars[ink], vars[fill]), `${id}, ${name} : ${ink} sur ${fill}`).toBeGreaterThanOrEqual(4.45);
        }
      }
    }
  });

  it("les palettes proposées sont valides, uniques, et n'ont besoin d'aucun ajustement", () => {
    expect(new Set(PALETTES.map((palette) => palette.id)).size).toBe(PALETTES.length);
    for (const palette of PALETTES) {
      const theme: PageTheme = { colors: palette.colors, gradients: { ...EMPTY_THEME.gradients, ...palette.gradients }, fonts: EMPTY_THEME.fonts };
      expect(isHexColor(palette.accent), palette.name).toBe(true);
      expect(themeSchema.safeParse(theme).success, palette.name).toBe(true);
      expect(computeTheme("braise", palette.accent, theme).notices, palette.name).toEqual([]);
    }
  });
});

describe("l'apparence enregistrée", () => {
  it("fait l'aller-retour par une adresse", () => {
    expect(decodeTheme(encodeTheme(FULL))).toEqual(FULL);
    expect(encodeTheme(FULL)).toMatch(/^[\w-]+$/);
  });

  it("refuse ce qui est abîmé ou malveillant", () => {
    for (const bad of [undefined, "", "pas du base64 !", "e30", encodeTheme({ ...FULL, colors: { ...FULL.colors!, page: "red;}body{display:none" } })]) {
      expect(decodeTheme(bad)).toBeNull();
    }
    expect(parseTheme(undefined)).toBeNull();
    expect(parseTheme({ ...FULL, fonts: { title: "comic-sans", text: null } })).toBeNull();
    expect(parseTheme({ ...FULL, gradients: { ...FULL.gradients, page: { colors: ["#000000"], angle: 0 } } })).toBeNull();
  });

  it("refuse une police d'affiche pour les textes", () => {
    expect(parseTheme({ ...FULL, fonts: { title: "anton", text: null } })).not.toBeNull();
    expect(parseTheme({ ...FULL, fonts: { title: null, text: "anton" } })).toBeNull();
  });

  it("le formulaire accepte une apparence, son absence, et refuse un texte abîmé", () => {
    const base = { template: "braise", accentColor: "#F2622E" };
    expect(appearanceSchema.parse({ ...base, theme: JSON.stringify(FULL) }).theme).toEqual(FULL);
    expect(isEmptyTheme(appearanceSchema.parse(base).theme)).toBe(true);
    expect(appearanceSchema.safeParse({ ...base, theme: "{" }).success).toBe(false);
    expect(appearanceSchema.safeParse({ ...base, theme: '{"colors":1}' }).success).toBe(false);
  });
});

describe("les polices proposées", () => {
  const folder = path.resolve(process.cwd(), "public/fonts");

  it("sont toutes sur le site, et légères", () => {
    for (const id of FONT_IDS) {
      for (const { file } of fontFiles(id)) {
        expect(existsSync(path.join(folder, file)), file).toBe(true);
        expect(statSync(path.join(folder, file)).size, file).toBeLessThan(52 * 1024);
      }
      expect(statSync(path.join(folder, specimenFile(id))).size, `extrait de ${id}`).toBeLessThan(12 * 1024);
    }
  });

  it("une écriture à la main ne passe jamais en capitales, les autres gardent celles du modèle", () => {
    for (const id of FONT_IDS) {
      const vars = themeStyle("marche", "#F2622E", { ...EMPTY_THEME, fonts: { title: id, text: null } });
      expect(vars["--title-case"], id).toBe(FONTS[id].group === "manuscrite" ? "none" : undefined);
      expect(Number(vars["--title-em"]), id).toBe(FONT_WIDTHS[id][0]);
      expect(Number(vars["--title-em-caps"]), id).toBeGreaterThan(0.3);
    }
  });

  it("un titre connaît la longueur de son plus long mot", () => {
    expect(fit("Le Palmier")).toEqual({ "--longest": 7 });
    expect(fit("Le Grand Maquis de la Riviera Palmeraie")).toEqual({ "--longest": 9 });
    expect(fit("")).toEqual({ "--longest": 1 });
  });

  it("chaque famille en propose au moins une, et les textes ont du choix", () => {
    for (const group of FONT_GROUPS) expect(FONT_IDS.some((id) => FONTS[id].group === group.id), group.name).toBe(true);
    expect(FONT_IDS.filter((id) => FONTS[id].text).length).toBeGreaterThanOrEqual(10);
    expect(FONT_IDS.filter((id) => FONTS[id].group === "manuscrite" && FONTS[id].text).length).toBeGreaterThanOrEqual(2);
  });
});
