import type { PlanId } from "@/config/plans";
import type { TemplateId } from "@/config/templates";
import type { PageTheme } from "@/lib/theme/types";

/*
 * La forme des données enregistrées dans Firestore (ARCHITECTURE.md §5).
 * Les dates sont des nombres de millisecondes : elles voyagent sans conversion
 * entre le serveur, le cache et le navigateur.
 */

export const ESTABLISHMENT_TYPES = ["restaurant", "maquis", "bar", "hotel", "residence"] as const;
export type EstablishmentType = (typeof ESTABLISHMENT_TYPES)[number];

export const ROLES = ["owner", "manager", "waiter", "kitchen"] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = ["new", "accepted", "ready", "served", "rejected", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  establishmentIds: string[];
  createdAt: number;
}

export interface Subscription {
  plan: PlanId;
  /** Fin de l'essai gratuit. */
  trialEndsAt: number;
  /** Fin de la dernière période payée ; `null` tant que rien n'a été payé. */
  periodEndsAt: number | null;
  /** Coupure décidée à la main par l'administration. */
  suspended: boolean;
}

export interface Establishment {
  id: string;
  name: string;
  slug: string;
  type: EstablishmentType;
  ownerId: string;
  description: string;
  address: string;
  district: string;
  city: string;
  phone: string;
  whatsapp: string;
  /** Horaires, en texte libre : « Tous les jours, 11 h – 23 h ». */
  hours: string;
  logoUrl: string | null;
  coverUrl: string | null;
  template: TemplateId;
  accentColor: string;
  /** Les couleurs libres, dégradés et polices du gérant. Absent ou `null` : ceux du modèle. */
  theme?: PageTheme | null;
  /** Le menu est aussi proposé en anglais. */
  english: boolean;
  googleReviewUrl: string;
  /** La page est en ligne. */
  published: boolean;
  /** `null` tant que la création guidée n'est pas terminée. */
  subscription: Subscription | null;
  /** L'écran de la création guidée où le gérant s'est arrêté (2 à 4) ; `null` une fois terminée. */
  setupStep: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface Member {
  userId: string;
  role: Role;
  name: string;
  email: string;
  addedAt: number;
}

export interface Category {
  id: string;
  name: string;
  nameEn: string;
  position: number;
  visible: boolean;
}

export interface ItemPhoto {
  /** Vignette, 400 px de large. */
  thumb: string;
  /** Grande image, 1 200 px de large. */
  large: string;
}

export interface Item {
  id: string;
  categoryId: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  /** En FCFA. `null` pour une ligne d'information sans prix (Wi-Fi, horaires…). */
  price: number | null;
  /** Mention affichée à la place du prix : « Gratuit », « Inclus ». */
  note: string;
  photo: ItemPhoto | null;
  /** Faux = en rupture. */
  available: boolean;
  position: number;
}

export interface Zone {
  id: string;
  name: string;
  position: number;
}

export interface Table {
  id: string;
  zoneId: string;
  number: number;
  /** « Étage — Table 12 ». */
  label: string;
  /** Le code du QR Code (src/lib/orders/table-code.ts). Absent : une table créée avant les codes. */
  code?: string;
  /** Les additions ouvertes à cette table. */
  openTabs?: string[];
}

export interface OrderLine {
  itemId: string;
  /** Nom et prix copiés au moment de la commande : ils ne bougent plus ensuite. */
  name: string;
  price: number;
  quantity: number;
  /** Pour qui : la clé d'une personne de l'addition, ou « all » pour un plat à partager. */
  who?: string;
  /** Rajouté après l'envoi, alors que le personnel n'avait pas encore accepté. */
  added?: true;
}

/** Une remarque, et la personne qui l'a écrite. */
export interface GuestNote {
  who: string;
  text: string;
}

export interface Order {
  id: string;
  establishmentId: string;
  tableId: string | null;
  tableLabel: string;
  /** L'addition dont elle fait partie. Absent : une commande d'avant les additions. */
  tabId?: string;
  /** Envoyée par les clients, ou prise de vive voix par le personnel. */
  by?: "guest" | "staff";
  /** La personne de l'addition qui a touché « Envoyer ». */
  sentBy?: string;
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
  /** Toutes les remarques réunies, sans les prénoms. */
  note: string;
  notes?: GuestNote[];
  rejectReason: string;
  /** Qui l'a annulée : le client lui-même, ou le personnel. */
  cancelledBy?: "guest" | "staff";
  /** La dernière fois que le client a relancé le personnel, et combien de fois. */
  nudgedAt?: number;
  nudges?: number;
  createdAt: number;
  updatedAt: number;
}

/** Une personne à table (ARCHITECTURE.md §5). */
export interface Guest {
  /** « Personne 2 » : son rang ne change plus, même si quelqu'un s'en va. */
  rank: number;
  /** Facultatif ; effacé quand l'addition est payée. */
  name: string;
  /** L'empreinte du téléphone qui choisit pour elle. */
  device: string;
  /** Un ami sans téléphone : un autre choisit pour lui. */
  friend: boolean;
  /** Son dernier geste sur le panier. */
  touchedAt: number;
  /** Le numéro du dernier message de son téléphone : un message plus ancien, arrivé en retard, ne change rien. */
  seq?: number;
}

/** Le panier de la table : pour qui → quel article → combien. La clé « all » : à partager. */
export type Draft = Record<string, Record<string, number>>;

/** L'addition d'une table : le panier que tous remplissent, puis les commandes envoyées. */
export interface Tab {
  id: string;
  establishmentId: string;
  tableId: string;
  /** « Salle — Table 4 », ou « Salle — Table 4 bis » pour une deuxième addition à la même table. */
  label: string;
  status: "open" | "paid";
  guests: Record<string, Guest>;
  draft: Draft;
  /** Les remarques pas encore envoyées, par personne. */
  notes: Record<string, string>;
  /** Les commandes envoyées, de la plus ancienne à la plus récente. */
  orders: string[];
  /** Les numéros des derniers envois : un envoi répété ne part pas deux fois. */
  requests: string[];
  /** Ce qui est à payer, commandes refusées et annulées déduites. */
  total: number;
  dishes: number;
  sentBy: string | null;
  /** Une commande est revenue dans le panier : qui l'a renvoyée, et pourquoi. `null` après l'envoi suivant. */
  returned: { by: "guest" | "staff"; reason: string } | null;
  /** De nouveaux clients, à la même table, ont dit ne pas être de cette addition. */
  strangers: boolean;
  /** Compte les changements : un téléphone ne revient jamais à un état plus ancien. */
  rev: number;
  createdAt: number;
  /** Le dernier geste : un choix, un envoi, un ajout du serveur. */
  touchedAt: number;
  /** Le dernier envoi ; `null` tant que rien n'est parti. */
  orderedAt: number | null;
  paidAt: number | null;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  orderId: string | null;
  /** L'addition notée : chaque téléphone de la table peut donner son avis. */
  tabId?: string;
  createdAt: number;
}

export interface DayStats {
  /** `aaaa-mm-jj`. */
  date: string;
  scans: number;
  orders: number;
  revenue: number;
  whatsappOrders: number;
}

export interface Invitation {
  code: string;
  establishmentId: string;
  establishmentName: string;
  role: Role;
  email: string;
  expiresAt: number;
  usedAt: number | null;
}

export interface Payment {
  id: string;
  establishmentId: string;
  establishmentName: string;
  amount: number;
  plan: PlanId;
  months: number;
  method: "wave" | "orange" | "mtn" | "moov" | "cash";
  reference: string;
  recordedBy: string;
  createdAt: number;
}

export interface AdminLog {
  id: string;
  adminId: string;
  action: string;
  targetId: string;
  details: string;
  createdAt: number;
}
