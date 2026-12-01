import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign, type ECDH } from "node:crypto";

/*
 * Les notifications du navigateur (Web Push), sans service intermédiaire : le
 * message est chiffré pour l'appareil (RFC 8291) et signé par notre clé
 * (RFC 8292), puis remis au service de notifications de Google, Apple ou
 * Mozilla, qui ne peut pas le lire. Vérifié avec l'exemple officiel de la RFC
 * (web-push.test.ts).
 */

/** L'adresse et les clés d'un appareil, données par son navigateur. */
export interface PushTarget {
  endpoint: string;
  /** Sa clé publique et son secret, en base64url. */
  p256dh: string;
  auth: string;
}

/** Les services de notifications des navigateurs. Le serveur n'écrit à aucune autre adresse, quoi qu'un appareil prétende. */
const SERVICES = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

/** Cette adresse est-elle bien celle d'un service de notifications ? */
export function isPushService(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.port === "" && SERVICES.test(url.hostname);
  } catch {
    return false;
  }
}

const CURVE = "prime256v1";
const base64url = (data: Buffer | string) => Buffer.from(data).toString("base64url");
const hmac = (key: Buffer, ...parts: Buffer[]) => parts.reduce((hash, part) => hash.update(part), createHmac("sha256", key)).digest();
const ONE = Buffer.from([1]);

/** Notre clé publique, déduite de la clé secrète. Le navigateur en a besoin pour s'abonner. */
export function publicKeyOf(privateKey: string): string {
  const pair = createECDH(CURVE);
  pair.setPrivateKey(Buffer.from(privateKey, "base64url"));
  return pair.getPublicKey("base64url");
}

/** Chiffre un message pour un appareil (RFC 8291). `sender` et `salt` ne se donnent que dans les tests. */
export function encrypt(
  message: Buffer,
  target: Pick<PushTarget, "p256dh" | "auth">,
  { sender, salt = randomBytes(16) }: { sender?: ECDH; salt?: Buffer } = {},
): Buffer {
  const receiverKey = Buffer.from(target.p256dh, "base64url");
  const pair = sender ?? createECDH(CURVE);
  if (!sender) pair.generateKeys();
  const senderKey = pair.getPublicKey();

  const shared = hmac(Buffer.from(target.auth, "base64url"), pair.computeSecret(receiverKey));
  const material = hmac(shared, Buffer.from("WebPush: info\0"), receiverKey, senderKey, ONE);
  const secret = hmac(salt, material);
  const key = hmac(secret, Buffer.from("Content-Encoding: aes128gcm\0"), ONE).subarray(0, 16);
  const nonce = hmac(secret, Buffer.from("Content-Encoding: nonce\0"), ONE).subarray(0, 12);

  const cipher = createCipheriv("aes-128-gcm", key, nonce);
  // L'octet 2 ferme le message : il tient en un seul bloc.
  const sealed = Buffer.concat([cipher.update(Buffer.concat([message, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([senderKey.length]), senderKey, sealed]);
}

/** La signature qui prouve au service de notifications que le message vient bien de nous (RFC 8292). */
export function authorization(endpoint: string, privateKey: string, subject: string, now = Date.now()): string {
  const publicKey = publicKeyOf(privateKey);
  const point = Buffer.from(publicKey, "base64url");
  const header = base64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = base64url(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject }));
  const key = createPrivateKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", d: privateKey, x: base64url(point.subarray(1, 33)), y: base64url(point.subarray(33)) },
  });
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${header}.${claims}.${base64url(signature)}, k=${publicKey}`;
}

/** Remet un message. `gone` : l'appareil n'existe plus, il faut l'oublier. */
export async function push(
  target: PushTarget,
  message: object,
  { privateKey, subject, ttl = 600 }: { privateKey: string; subject: string; ttl?: number },
): Promise<"sent" | "gone" | "failed"> {
  try {
    const response = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: authorization(target.endpoint, privateKey, subject),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        // Passé ce délai, une commande n'a plus besoin de sonner.
        TTL: String(ttl),
        Urgency: "high",
      },
      body: new Uint8Array(encrypt(Buffer.from(JSON.stringify(message)), target)),
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404 || response.status === 410) return "gone";
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
