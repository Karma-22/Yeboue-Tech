import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendCodeEmail } from "./send";

/** Remplace `fetch` : Brevo répond ce qu'on lui dit, et on garde la trace de chaque appel. */
function fakeBrevo(status: number, answer: unknown) {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async () => new Response(JSON.stringify(answer), { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv("BREVO_API_KEY", "cle-de-test");
  vi.stubEnv("BREVO_SENDER", "yebouetech@exemple.ci");
  vi.stubEnv("RESEND_API_KEY", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("l'envoi du code par Brevo", () => {
  it("envoie le code avec la clé, l'expéditeur et les deux versions du message", async () => {
    const fetch = fakeBrevo(201, { messageId: "<1@brevo>" });

    expect(await sendCodeEmail("awa@exemple.ci", "482915", "verify")).toBe(true);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("cle-de-test");
    const body = JSON.parse(String(init.body));
    expect(body.sender).toEqual({ name: "Yéboué Tech", email: "yebouetech@exemple.ci" });
    expect(body.replyTo).toEqual({ name: "Yéboué Tech", email: "yebouetech@exemple.ci" });
    expect(body.to).toEqual([{ email: "awa@exemple.ci" }]);
    expect(body.subject).toBe("482915 est votre code Yéboué Tech");
    expect(body.htmlContent).toContain("/email/logo.gif");
    expect(body.textContent).toContain("482915");
  });

  it("ne fait pas planter la page quand Brevo refuse, et écrit pourquoi dans le journal", async () => {
    fakeBrevo(400, { code: "account_under_validation", message: "Your account is under validation" });
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await sendCodeEmail("awa@exemple.ci", "482915", "reset")).toBe(false);
    expect(String(journal.mock.calls[0])).toContain("account_under_validation");
  });

  it("sans Brevo ni Resend, écrit l'e-mail dans la console au lieu de l'envoyer", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    const fetch = fakeBrevo(201, {});
    const console_ = vi.spyOn(console, "log").mockImplementation(() => {});

    expect(await sendCodeEmail("awa@exemple.ci", "482915", "verify")).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(String(console_.mock.calls[0])).toContain("482915");
  });
});
