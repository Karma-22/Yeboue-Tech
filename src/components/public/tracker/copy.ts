import type { OrderStatus } from "@/lib/db/types";

/* Les mots de la page de suivi, dans les deux langues. Elle n'en reçoit que la langue : ces textes ne voyagent pas depuis le serveur. */

export interface TrackerCopy {
  status: Record<OrderStatus, [title: string, text: string]>;
  cancelledByYou: string;
  cancelledByTable: string;
  comesBack: string;
  seeCart: string;
  steps: [string, string, string, string];
  live: string;
  lost: string;
  late: string;
  lateHint: string;
  nudge: string;
  nudged: (time: string) => string;
  repeated: string;
  cancel: string;
  cancelAsk: string;
  cancelYes: string;
  cancelNo: string;
  cancelLate: string;
  failed: string;
  total: string;
  wholeTable: string;
  myShare: string;
  divided: (people: number) => string;
  meTitle: string;
  shared: string;
  person: (rank: number) => string;
  people: (count: number) => string;
  youSent: string;
  sentBy: (name: string) => string;
  byStaff: string;
  detail: string;
  equal: string;
  each: string;
  fewer: string;
  more: string;
  draft: (dishes: number) => string;
  add: string;
  paidTitle: string;
  paidText: string;
  note: string;
  back: string;
  reviewTitle: string;
  reviewPlaceholder: string;
  reviewSend: string;
  google: string;
  stars: (count: number) => string;
}

export const TRACKER_COPY: Record<"fr" | "en", TrackerCopy> = {
  fr: {
    status: {
      new: ["Commande envoyée", "En attente de confirmation par le personnel."],
      accepted: ["En préparation", "Le personnel a accepté votre commande."],
      ready: ["Votre commande est prête", "Elle arrive à votre table."],
      served: ["Bon appétit !", "Merci pour votre commande."],
      rejected: ["Commande refusée", "Adressez-vous au personnel."],
      cancelled: ["Commande annulée", "Adressez-vous au personnel."],
    },
    cancelledByYou: "Vous l'avez annulée. Rien ne sera préparé.",
    cancelledByTable: "Votre table l'a annulée. Rien ne sera préparé.",
    comesBack: "Vos plats sont revenus dans le panier : corrigez, puis renvoyez.",
    seeCart: "Retourner au panier",
    steps: ["Envoyée", "En préparation", "Prête", "Servie"],
    live: "Suivi en direct",
    lost: "Connexion perdue : l'état affiché peut dater.",
    late: "Personne n'a encore répondu",
    lateHint: "Faites signe à un serveur : votre commande est enregistrée, mais elle n'a peut-être pas été vue.",
    nudge: "Relancer le personnel",
    nudged: (time) => `Relancé à ${time}`,
    repeated: "Cette commande était déjà partie : elle n'a pas été envoyée une deuxième fois. Si vous aviez ajouté un plat depuis, il est resté dans le panier.",
    cancel: "Annuler ma commande",
    cancelAsk: "Annuler cette commande ?",
    cancelYes: "Oui, annuler",
    cancelNo: "Non, la garder",
    cancelLate: "Trop tard : le personnel vient de l'accepter. Appelez un serveur.",
    failed: "Cela n'a pas fonctionné. Réessayez, ou appelez un serveur.",
    total: "Total",
    wholeTable: "Toute la table",
    myShare: "Ma part",
    divided: (people) => `divisé par ${people}`,
    meTitle: "Moi",
    shared: "À partager",
    person: (rank) => `Personne ${rank}`,
    people: (count) => `${count} personnes`,
    youSent: "Vous avez envoyé la commande de la table.",
    sentBy: (name) => `${name} a envoyé la commande de la table.`,
    byStaff: "Pris par le serveur",
    detail: "Voir toute l'addition",
    equal: "En parts égales",
    each: "chacun",
    fewer: "Une personne de moins",
    more: "Une personne de plus",
    draft: (dishes) => `Un panier est en cours : ${dishes} plat${dishes > 1 ? "s" : ""}.`,
    add: "Rajouter quelque chose",
    paidTitle: "Merci, à bientôt !",
    paidText: "L'addition est payée.",
    note: "Votre remarque",
    back: "Retour à la carte",
    reviewTitle: "Comment c'était ?",
    reviewPlaceholder: "Un mot pour l'équipe (facultatif)",
    reviewSend: "Envoyer mon avis",
    google: "Le dire aussi sur Google",
    stars: (count) => `${count} sur 5`,
  },
  en: {
    status: {
      new: ["Order sent", "Waiting for the staff to confirm."],
      accepted: ["Being prepared", "The staff has accepted your order."],
      ready: ["Your order is ready", "It is on its way to your table."],
      served: ["Enjoy!", "Thank you for your order."],
      rejected: ["Order declined", "Please ask a member of staff."],
      cancelled: ["Order cancelled", "Please ask a member of staff."],
    },
    cancelledByYou: "You cancelled it. Nothing will be prepared.",
    cancelledByTable: "Your table cancelled it. Nothing will be prepared.",
    comesBack: "Your dishes are back in the basket: change them, then send again.",
    seeCart: "Back to the basket",
    steps: ["Sent", "Preparing", "Ready", "Served"],
    live: "Live tracking",
    lost: "Connection lost: this status may be out of date.",
    late: "Nobody has answered yet",
    lateHint: "Please wave at a waiter: your order is recorded, but it may not have been seen.",
    nudge: "Remind the staff",
    nudged: (time) => `Reminded at ${time}`,
    repeated: "This order had already been sent: it was not sent a second time. If you added a dish since, it is still in the basket.",
    cancel: "Cancel my order",
    cancelAsk: "Cancel this order?",
    cancelYes: "Yes, cancel",
    cancelNo: "No, keep it",
    cancelLate: "Too late: the staff has just accepted it. Please call a waiter.",
    failed: "That did not work. Please try again, or call a waiter.",
    total: "Total",
    wholeTable: "Whole table",
    myShare: "My share",
    divided: (people) => `split ${people} ways`,
    meTitle: "Me",
    shared: "To share",
    person: (rank) => `Guest ${rank}`,
    people: (count) => `${count} people`,
    youSent: "You sent the table's order.",
    sentBy: (name) => `${name} sent the table's order.`,
    byStaff: "Taken by the waiter",
    detail: "See the whole bill",
    equal: "Split equally",
    each: "each",
    fewer: "One person fewer",
    more: "One person more",
    draft: (dishes) => `A basket is being filled: ${dishes} dish${dishes > 1 ? "es" : ""}.`,
    add: "Add something",
    paidTitle: "Thank you, see you soon!",
    paidText: "The bill is paid.",
    note: "Your request",
    back: "Back to the menu",
    reviewTitle: "How was it?",
    reviewPlaceholder: "A word for the team (optional)",
    reviewSend: "Send my review",
    google: "Say it on Google too",
    stars: (count) => `${count} out of 5`,
  },
};
