import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inspectEmail } from "./health";

const KEY = "xkeysib-0123456789abcdef-AbCdEf";
const SENDER = "yebouetech@exemple.ci";

type Reply = [status: number, body: unknown];
const READY: { account: Reply; senders: Reply } = {
  account: [200, { relay: { enabled: true } }],
  senders: [200, { senders: [{ email: SENDER, active: true }] }],
};

/** Un faux Brevo, qui répond ce qu'on lui dit à chacune des deux questions. */
function fakeBrevo(replies: Partial<typeof READY> = {}) {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async (url) => {
    const [status, body] = { ...READY, ...replies }[url.endsWith("/account") ? "account" : "senders"];
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "un-vrai-projet");
  vi.stubEnv("BREVO_API_KEY", KEY);
  vi.stubEnv("BREVO_SENDER", SENDER);
  vi.stubEnv("RESEND_API_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("l'état des e-mails", () => {
  it("dit que tout est prêt, sans envoyer d'e-mail", async () => {
    const fetch = fakeBrevo();
    expect(await inspectEmail()).toBe("pret");
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(["https://api.brevo.com/v3/account", "https://api.brevo.com/v3/senders"]);
    expect(fetch.mock.calls.every(([, init]) => (init.method ?? "GET") === "GET")).toBe(true);
  });

  it("ne dérange pas Brevo quand les réglages sont faux", async () => {
    const fetch = fakeBrevo();
    vi.stubEnv("BREVO_SENDER", KEY);
    expect(await inspectEmail()).toBe("cle-dans-expediteur");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("distingue une clé fausse d'une adresse IP bloquée", async () => {
    fakeBrevo({ account: [401, { code: "unauthorized", message: "Key not found" }] });
    expect(await inspectEmail()).toBe("cle-refusee");
    fakeBrevo({ account: [401, { code: "unauthorized", message: "We have detected you are using an unrecognised IP address 1.2.3.4." }] });
    expect(await inspectEmail()).toBe("adresse-ip-bloquee");
  });

  it("reconnaît un compte que Brevo n'a pas encore ouvert à l'envoi", async () => {
    fakeBrevo({ account: [200, { relay: { enabled: false } }] });
    expect(await inspectEmail()).toBe("envoi-pas-active");
    fakeBrevo({ account: [403, { code: "permission_denied", message: "not yet activated" }] });
    expect(await inspectEmail()).toBe("envoi-pas-active");
    fakeBrevo({ account: [400, { code: "account_under_validation", message: "under validation" }] });
    expect(await inspectEmail()).toBe("compte-en-validation");
  });

  it("contrôle l'expéditeur", async () => {
    fakeBrevo({ senders: [200, { senders: [{ email: "autre@exemple.ci", active: true }] }] });
    expect(await inspectEmail()).toBe("expediteur-inconnu");
    fakeBrevo({ senders: [200, { senders: [{ email: SENDER.toUpperCase(), active: false }] }] });
    expect(await inspectEmail()).toBe("expediteur-non-verifie");
  });

  it("ne prend pas une clé restreinte pour une clé fausse ou un compte fermé", async () => {
    // Brevo ne dit pas avec quel numéro il refuse : on essaie les deux plausibles.
    for (const status of [401, 403]) {
      const denied: Reply = [status, { code: "permission_denied", message: 'Access denied for resource "account". The API key does not include the required permission.' }];
      fakeBrevo({ account: denied });
      expect(await inspectEmail()).toBe("non-controlable");
      fakeBrevo({ senders: denied });
      expect(await inspectEmail()).toBe("pret-expediteur-non-controle");
    }
  });

  it("ne plante pas quand Brevo ne répond pas", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await inspectEmail()).toBe("brevo-injoignable");
  });
});
