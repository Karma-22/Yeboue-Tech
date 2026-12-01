import { describe, expect, it } from "vitest";
import { hexToHsv, hsvToHex, readHex } from "./hsv";

describe("le sélecteur de couleur", () => {
  it("retrouve chaque couleur après l'aller-retour", () => {
    for (const hex of ["#000000", "#FFFFFF", "#808080", "#F2622E", "#14213D", "#00FF00", "#0000FF", "#FF00FF", "#2EC2EA", "#010203"]) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  it("connaît les teintes de base", () => {
    expect(hexToHsv("#FF0000")).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv("#00FF00").h).toBe(120);
    expect(hexToHsv("#0000FF").h).toBe(240);
    expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe("#FF0000");
  });

  it("comprend ce qu'une personne tape", () => {
    expect(readHex("FFF")).toBe("#FFFFFF");
    expect(readHex(" #f2622e ")).toBe("#F2622E");
    for (const unfinished of ["", "#", "ff", "ffff", "rouge", "#12345g"]) expect(readHex(unfinished)).toBeNull();
  });
});
