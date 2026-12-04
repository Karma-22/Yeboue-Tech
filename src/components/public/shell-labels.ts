/*
 * Les textes du panier et de la fiche d'un article, dans les deux langues.
 * Ils vivent hors du composant : une page du serveur doit pouvoir les lire.
 * Ce qui est entre accolades est remplacé par `fill`.
 */

import type { OrderProblem } from "@/lib/orders/rules";

/** Met les valeurs à leur place : « {name} a envoyé » devient « Awa a envoyé ». */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole));
}

/** Les mots du panier de la table. Les paires : au singulier, au pluriel. */
export interface TableLabels {
  cart: string;
  hint: string;
  forWhom: string;
  me: string;
  meTitle: string;
  shared: string;
  sharedTitle: string;
  person: string;
  noPhone: string;
  youAre: string;
  joined: string;
  myName: string;
  namePlaceholder: string;
  nameSave: string;
  notWithThem: string;
  friend: string;
  friendPlaceholder: string;
  friendAdd: string;
  nothing: string;
  send: string;
  busy: [string, string];
  empty: [string, string];
  wait: string;
  sendAnyway: string;
  askTitle: string;
  askBody: string;
  askYes: string;
  askNo: string;
  people: [string, string];
  dishes: [string, string];
  and: string;
  sentBy: string;
  justSent: string;
  refused: string;
  refusedWhy: string;
  cancelled: string;
  returned: string;
  seeCart: string;
  paid: string;
  offline: string;
  follow: string;
  close: string;
}

export interface ShellLabels {
  table: TableLabels;
  add: string;
  remove: string;
  soldOut: string;
  viewCart: string;
  cartTitle: string;
  cartHintTable: string;
  cartHintWhatsapp: string;
  note: string;
  notePlaceholder: string;
  total: string;
  send: string;
  sendWhatsapp: string;
  sending: string;
  previewNotice: string;
  whatsappHello: string;
  /** Le serveur n'a pas répondu. */
  error: string;
  /** Le serveur a refusé : pourquoi. « {item} » est le nom du plat en cause. */
  problems: Record<OrderProblem, string>;
  unknownItem: string;
  follow: string;
}

export const SHELL_LABELS: Record<"fr" | "en", ShellLabels> = {
  fr: {
    table: {
      cart: "Panier de la table",
      hint: "Toute la table remplit ce panier. Un seul envoi suffit.",
      forWhom: "Pour",
      me: "moi",
      meTitle: "Moi",
      shared: "à partager",
      sharedTitle: "À partager",
      person: "Personne {n}",
      noPhone: "sans téléphone",
      youAre: "Vous êtes « {name} » à cette table.",
      joined: "Vous rejoignez cette table.",
      myName: "Mettre mon prénom",
      namePlaceholder: "Votre prénom",
      nameSave: "OK",
      notWithThem: "Pas avec eux ?",
      friend: "Commander aussi pour un ami sans téléphone",
      friendPlaceholder: "Son prénom (facultatif)",
      friendAdd: "Ajouter",
      nothing: "Rien pour l'instant",
      send: "Envoyer pour toute la table",
      busy: ["{names} choisit encore.", "{names} choisissent encore."],
      empty: ["{names} n'a encore rien choisi.", "{names} n'ont encore rien choisi."],
      wait: "J'attends",
      sendAnyway: "Envoyer quand même",
      askTitle: "Une addition est déjà ouverte à cette table",
      askBody: "Êtes-vous avec eux ?",
      askYes: "Oui, je suis avec eux",
      askNo: "Non, je viens d'arriver",
      people: ["{n} personne", "{n} personnes"],
      dishes: ["{n} plat commandé", "{n} plats commandés"],
      and: "et",
      sentBy: "{name} a envoyé la commande de la table.",
      justSent: "{name} vient d'envoyer la commande de la table. Rien n'est parti deux fois.",
      refused: "Le restaurant a refusé la commande. Vos plats sont revenus ici : corrigez, puis renvoyez.",
      refusedWhy: "Le restaurant a refusé la commande : « {reason} ». Vos plats sont revenus ici : corrigez, puis renvoyez.",
      cancelled: "La commande est annulée. Vos plats sont revenus ici.",
      returned: "La commande est revenue dans le panier.",
      seeCart: "Voir",
      paid: "L'addition est payée. Merci, à bientôt !",
      offline: "Pas de connexion. Vos choix restent sur ce téléphone et partiront dès qu'elle revient.",
      follow: "Suivre la commande de la table",
      close: "Fermer",
    },
    add: "Ajouter",
    remove: "Retirer",
    soldOut: "En rupture pour le moment",
    viewCart: "Voir mon panier",
    cartTitle: "Votre commande",
    cartHintTable: "Vérifiez, puis envoyez : elle arrive directement au comptoir.",
    cartHintWhatsapp: "Vérifiez, puis envoyez : le message s'écrit tout seul dans WhatsApp.",
    note: "Une remarque ?",
    notePlaceholder: "Sans piment, bien cuit…",
    total: "Total",
    send: "Envoyer la commande",
    sendWhatsapp: "Envoyer sur WhatsApp",
    sending: "Envoi…",
    previewNotice: "Ceci est un aperçu : la commande n'est pas envoyée.",
    whatsappHello: "Bonjour, je souhaite commander :",
    error: "La réponse n'est pas arrivée : Internet a peut-être coupé. Touchez de nouveau « Envoyer » : rien ne partira deux fois.",
    problems: {
      empty: "Votre panier est vide.",
      "too-large": "Ce panier est trop gros pour être envoyé d'un coup. Appelez un serveur.",
      unavailable: "« {item} » vient de tomber en rupture. Retirez-le de votre panier.",
      "no-price": "« {item} » ne se commande pas en ligne.",
      "unknown-item": "La carte vient de changer. Rechargez la page, puis recommencez.",
      "too-many": "Beaucoup de commandes en même temps. Réessayez dans une minute, ou appelez un serveur.",
      unreadable: "Votre panier n'a pas pu être lu. Rechargez la page.",
      closed: "La commande sur place n'est pas disponible pour le moment. Appelez un serveur.",
      "no-table": "Le QR Code de cette table a changé. Scannez-le de nouveau.",
      locked: "Les commandes en ligne sont suspendues un instant. Appelez un serveur.",
      gone: "Cette addition vient d'être payée. Vos choix sont gardés : touchez de nouveau « Envoyer » pour en ouvrir une autre.",
      already: "La commande de la table vient de partir. Rien n'est parti deux fois.",
      resting: "Le restaurant ne prend pas de commandes pour le moment. Votre panier est gardé : vous pourrez l'envoyer dès la reprise.",
    },
    unknownItem: "Un article",
    follow: "Suivre ma commande",
  },
  en: {
    table: {
      cart: "The table's basket",
      hint: "Everyone at the table fills this basket. It only needs to be sent once.",
      forWhom: "For",
      me: "me",
      meTitle: "Me",
      shared: "to share",
      sharedTitle: "To share",
      person: "Guest {n}",
      noPhone: "no phone",
      youAre: "You are “{name}” at this table.",
      joined: "You are joining this table.",
      myName: "Add my name",
      namePlaceholder: "Your first name",
      nameSave: "OK",
      notWithThem: "Not with them?",
      friend: "Also order for a friend without a phone",
      friendPlaceholder: "Their first name (optional)",
      friendAdd: "Add",
      nothing: "Nothing yet",
      send: "Send for the whole table",
      busy: ["{names} is still choosing.", "{names} are still choosing."],
      empty: ["{names} has not chosen anything yet.", "{names} have not chosen anything yet."],
      wait: "I'll wait",
      sendAnyway: "Send anyway",
      askTitle: "A bill is already open at this table",
      askBody: "Are you with them?",
      askYes: "Yes, I'm with them",
      askNo: "No, I've just arrived",
      people: ["{n} person", "{n} people"],
      dishes: ["{n} dish ordered", "{n} dishes ordered"],
      and: "and",
      sentBy: "{name} has sent the table's order.",
      justSent: "{name} has just sent the table's order. Nothing was sent twice.",
      refused: "The restaurant declined the order. Your dishes are back here: change them, then send again.",
      refusedWhy: "The restaurant declined the order: “{reason}”. Your dishes are back here: change them, then send again.",
      cancelled: "The order is cancelled. Your dishes are back here.",
      returned: "The order is back in the basket.",
      seeCart: "View",
      paid: "The bill is paid. Thank you, see you soon!",
      offline: "No connection. Your choices stay on this phone and will be sent as soon as it is back.",
      follow: "Follow the table's order",
      close: "Close",
    },
    add: "Add",
    remove: "Remove",
    soldOut: "Sold out for now",
    viewCart: "View my basket",
    cartTitle: "Your order",
    cartHintTable: "Check it, then send: it goes straight to the counter.",
    cartHintWhatsapp: "Check it, then send: the message writes itself in WhatsApp.",
    note: "Any request?",
    notePlaceholder: "No chilli, well done…",
    total: "Total",
    send: "Send the order",
    sendWhatsapp: "Send on WhatsApp",
    sending: "Sending…",
    previewNotice: "This is a preview: the order is not sent.",
    whatsappHello: "Hello, I would like to order:",
    error: "No answer came back: the connection may have dropped. Tap “Send” again: nothing will be sent twice.",
    problems: {
      empty: "Your basket is empty.",
      "too-large": "This basket is too big to send in one go. Please call a waiter.",
      unavailable: "“{item}” has just sold out. Please remove it from your basket.",
      "no-price": "“{item}” cannot be ordered online.",
      "unknown-item": "The menu has just changed. Reload the page and try again.",
      "too-many": "Many orders at once. Please try again in a minute, or call a waiter.",
      unreadable: "Your basket could not be read. Please reload the page.",
      closed: "Ordering from the table is not available right now. Please call a waiter.",
      "no-table": "This table's QR code has changed. Please scan it again.",
      locked: "Online ordering is paused for a moment. Please call a waiter.",
      gone: "This bill has just been paid. Your choices are kept: tap “Send” again to open a new one.",
      already: "The table's order has just been sent. Nothing was sent twice.",
      resting: "The restaurant isn't taking orders right now. Your basket is kept: you can send it as soon as they resume.",
    },
    unknownItem: "An item",
    follow: "Follow my order",
  },
};
