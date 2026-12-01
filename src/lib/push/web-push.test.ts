import { createECDH, createPublicKey, randomBytes, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { authorization, encrypt, isPushService, publicKeyOf } from "./web-push";

/* L'exemple officiel de la RFC 8291, annexe A : mêmes clés, même sel, même message, donc même résultat à l'octet près. */
const RFC = {
  message: "When I grow up, I want to be a watermelon",
  senderPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  senderPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  receiverPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  body: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};

describe("les notifications", () => {
  it("chiffre exactement comme l'exemple officiel", () => {
    const sender = createECDH("prime256v1");
    sender.setPrivateKey(Buffer.from(RFC.senderPrivate, "base64url"));
    const body = encrypt(Buffer.from(RFC.message), { p256dh: RFC.receiverPublic, auth: RFC.auth }, { sender, salt: Buffer.from(RFC.salt, "base64url") });
    expect(body.toString("base64url")).toBe(RFC.body);
  });

  it("change de clé et de sel à chaque message", () => {
    const target = { p256dh: RFC.receiverPublic, auth: RFC.auth };
    expect(encrypt(Buffer.from("a"), target).equals(encrypt(Buffer.from("a"), target))).toBe(false);
  });

  it("n'écrit qu'aux vrais services de notifications", () => {
    for (const good of ["https://fcm.googleapis.com/fcm/send/abc", "https://web.push.apple.com/Q", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x"]) {
      expect(isPushService(good), good).toBe(true);
    }
    for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.exemple.ci/x", "https://exemple.ci/fcm.googleapis.com", "https://127.0.0.1/x", "https://localhost/x", "https://fcm.googleapis.com:8443/x", "https://metadata.google.internal/", "rien", ""]) {
      expect(isPushService(bad), bad).toBe(false);
    }
  });

  it("retrouve la clé publique à partir de la clé secrète", () => {
    expect(publicKeyOf(RFC.senderPrivate)).toBe(RFC.senderPublic);
    // « npm run secret » tire 32 octets au hasard : cela fait une clé valable.
    expect(Buffer.from(publicKeyOf(randomBytes(32).toString("base64url")), "base64url")).toHaveLength(65);
  });

  it("signe pour le bon service, pour douze heures, et la signature se vérifie", () => {
    const now = Date.UTC(2026, 10, 30);
    const value = authorization("https://fcm.googleapis.com/fcm/send/abc", RFC.senderPrivate, "https://exemple.ci", now);
    const [, token, key] = /^vapid t=([^,]+), k=(.+)$/.exec(value)!;
    expect(key).toBe(RFC.senderPublic);
    const [header, claims, signature] = token.split(".");
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
      aud: "https://fcm.googleapis.com",
      exp: now / 1000 + 12 * 3600,
      sub: "https://exemple.ci",
    });
    const point = Buffer.from(key, "base64url");
    const publicKey = createPublicKey({
      format: "jwk",
      key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") },
    });
    expect(verify("sha256", Buffer.from(`${header}.${claims}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"))).toBe(true);
  });
});
