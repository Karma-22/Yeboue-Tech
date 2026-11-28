import { describe, expect, it } from "vitest";
import { codeEmail, escapeHtml, renderEmail } from "./template";

describe("l'e-mail du code", () => {
  const { html, text } = renderEmail(codeEmail("awa@exemple.ci", "482915", "verify"));

  it("met le code en six cases, chiffre par chiffre", () => {
    expect(html.match(/class="yt-digit /g)).toHaveLength(6);
    for (const digit of "482915") expect(html).toContain(`>${digit}</div>`);
  });

  it("garde le code d'un seul tenant dans la version texte et l'aperçu", () => {
    expect(text).toContain("482915");
    expect(html).toContain("Votre code : 482915.");
  });

  it("affiche le logo animé en image, jamais en SVG", () => {
    expect(html).toMatch(/<img src="[^"]+\/email\/logo\.gif"/);
    expect(html).not.toContain("<svg");
  });

  it("a un titre et un objet propres à chaque usage", () => {
    const reset = codeEmail("awa@exemple.ci", "482915", "reset");
    expect(reset.title).toBe("Changez votre mot de passe");
    expect(reset.subject).toContain("482915");
    expect(codeEmail("awa@exemple.ci", "482915", "verify").subject).toBe("482915 est votre code Yéboué Tech");
  });
});

describe("le gabarit", () => {
  it("rend inoffensif le texte qu'on lui donne", () => {
    const { html } = renderEmail({
      to: "awa@exemple.ci",
      subject: "Invitation",
      title: "Chez <Awa> & fils",
      intro: `Rejoignez "l'équipe"`,
      action: { label: "Accepter", url: "https://exemple.ci/?a=1&b=2" },
      outro: "À bientôt.",
    });
    expect(html).toContain("Chez &lt;Awa&gt; &amp; fils");
    expect(html).toContain("Rejoignez &quot;l&#39;équipe&quot;");
    expect(html).toContain('href="https://exemple.ci/?a=1&amp;b=2"');
    expect(html).not.toContain("<Awa>");
  });

  it("n'échappe rien de trop", () => {
    expect(escapeHtml("Gbaka & garba <3")).toBe("Gbaka &amp; garba &lt;3");
  });
});
