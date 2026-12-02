import { z } from "zod";
import { isPushService } from "./web-push";

/** Ce qu'envoie un téléphone qui veut recevoir les notifications. */
export const pushDeviceSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushService),
  p256dh: z.string().regex(/^[\w-]{80,100}$/),
  auth: z.string().regex(/^[\w-]{16,32}$/),
  label: z.string().trim().max(60),
});
