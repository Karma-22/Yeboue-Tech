import "server-only";

/*
 * Prévient le responsable du site, en dehors du site (REPONSES.md, section J).
 *
 * - Telegram : un robot créé avec @BotFather écrit dans votre conversation.
 *   Réglages : TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID.
 * - WhatsApp, en plus si on veut : par le service gratuit CallMeBot, qui écrit
 *   à votre propre numéro. Réglages : CALLMEBOT_WHATSAPP_PHONE et CALLMEBOT_WHATSAPP_APIKEY.
 *
 * Aucun réglage : le message n'est écrit que dans les journaux du serveur.
 */

const TIMEOUT_MS = 10_000;

async function sendTelegram(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) console.error(`[alerte] Telegram a refusé le message (code ${response.status}).`);
  return response.ok;
}

async function sendWhatsapp(text: string): Promise<boolean> {
  const phone = process.env.CALLMEBOT_WHATSAPP_PHONE;
  const apiKey = process.env.CALLMEBOT_WHATSAPP_APIKEY;
  if (!phone || !apiKey) return false;
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.search = new URLSearchParams({ phone, text, apikey: apiKey }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) console.error(`[alerte] CallMeBot a refusé le message (code ${response.status}).`);
  return response.ok;
}

/** Envoie l'alerte partout où c'est réglé. Rend la liste des canaux qui l'ont acceptée. */
export async function sendAlert(text: string): Promise<string[]> {
  const channels = [
    ["telegram", sendTelegram],
    ["whatsapp", sendWhatsapp],
  ] as const;
  const results = await Promise.all(
    channels.map(async ([name, send]) => {
      try {
        return (await send(text)) ? name : null;
      } catch (error) {
        console.error(`[alerte] Envoi ${name} impossible :`, error instanceof Error ? error.message : error);
        return null;
      }
    }),
  );
  const sent = results.filter((name): name is (typeof channels)[number][0] => name !== null);
  if (sent.length === 0) console.error(`[alerte] Aucune alerte n'est partie. Message :\n${text}`);
  return sent;
}
