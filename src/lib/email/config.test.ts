import { describe, expect, it } from "vitest";
import { EMAIL_PROBLEMS, emailConfig, maskSecrets } from "./config";

const KEY = "xkeysib-0123456789abcdef-AbCdEf";
const SENDER = "yebouetech@exemple.ci";
const LIVE = { NODE_ENV: "production", NEXT_PUBLIC_FIREBASE_PROJECT_ID: "un-vrai-projet" };

const problem = (name: keyof typeof EMAIL_PROBLEMS) => ({ kind: "problem", problem: name });

describe("les réglages des e-mails", () => {
  it("prend Brevo quand la clé et l'expéditeur sont là", () => {
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: KEY, BREVO_SENDER: SENDER })).toEqual({ kind: "brevo", key: KEY, sender: SENDER });
  });

  it("enlève les espaces, retours à la ligne et guillemets d'un copier-coller", () => {
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: ` "${KEY}"\n`, BREVO_SENDER: `${SENDER} \r\n` })).toEqual({
      kind: "brevo",
      key: KEY,
      sender: SENDER,
    });
  });

  it("reconnaît la clé collée à la place de l'adresse", () => {
    expect(emailConfig({ ...LIVE, BREVO_SENDER: KEY })).toEqual(problem("cle-dans-expediteur"));
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: KEY, BREVO_SENDER: KEY })).toEqual(problem("cle-dans-expediteur"));
  });

  it("reconnaît la clé SMTP prise pour la clé API", () => {
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: "xsmtpsib-0123-AbC", BREVO_SENDER: SENDER })).toEqual(problem("cle-smtp"));
  });

  it("dit ce qui manque, au lieu de passer à un autre service", () => {
    expect(emailConfig({ ...LIVE, BREVO_SENDER: SENDER, RESEND_API_KEY: "re_x" })).toEqual(problem("cle-absente"));
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: KEY, BREVO_SENDER: "  " })).toEqual(problem("expediteur-absent"));
    expect(emailConfig({ ...LIVE, BREVO_API_KEY: KEY, BREVO_SENDER: "Yéboué Tech" })).toEqual(problem("expediteur-invalide"));
  });

  it("sans aucun service : refuse en ligne, écrit dans la console en développement", () => {
    expect(emailConfig(LIVE)).toEqual(problem("rien-de-regle"));
    expect(emailConfig({ ...LIVE, NODE_ENV: "development" })).toEqual({ kind: "console" });
    expect(emailConfig({ ...LIVE, NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-yeboue-tech" })).toEqual({ kind: "console" });
  });

  it("garde Resend quand Brevo n'est pas réglé du tout", () => {
    expect(emailConfig({ ...LIVE, RESEND_API_KEY: "re_0123456789" })).toEqual({ kind: "resend", key: "re_0123456789" });
  });
});

describe("le journal ne recopie jamais une clé", () => {
  it("masque une clé Brevo, même inconnue du site", () => {
    expect(maskSecrets(`sender ${KEY} is not valid`, {})).toBe("sender [clé masquée] is not valid");
    expect(maskSecrets("xsmtpsib-99-Zz refusée", {})).toBe("[clé masquée] refusée");
  });

  it("masque les valeurs réglées, quelle que soit leur forme, mais laisse lire l'adresse", () => {
    const env = { BREVO_API_KEY: "eyJhcGlfa2V5IjoiLi4uIn0=\n", BREVO_SENDER: SENDER };
    const masked = maskSecrets(`Headers.append: "eyJhcGlfa2V5IjoiLi4uIn0=\n" is invalid, sender ${SENDER}`, env);
    expect(masked).not.toContain("eyJhcGlfa2V5");
    expect(masked).toContain(SENDER);
  });
});
