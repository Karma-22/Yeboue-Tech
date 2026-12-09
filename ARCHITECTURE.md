# Yéboué Tech — architecture complète

Ce document est le plan de construction. Le code doit le respecter ; toute divergence passe d'abord par une modification de ce fichier.
Le pourquoi des choix est dans [PROJET-SAAS.md](PROJET-SAAS.md), les explications dans [REPONSES.md](REPONSES.md).

Le code vit dans le dossier [plateforme/](plateforme/). L'ancien site (`index.html`, `css/`, `js/`) reste à la racine comme référence pour l'animation du téléphone.

**Avancement : voir le tableau de la section 16.**

Convention : **le code est écrit en anglais** (noms de fichiers, de variables, de collections), **l'interface est en français**. Un lexique figure en fin de document.

---

## 1. Vue d'ensemble

```
                         ┌─────────────────────────────────────┐
                         │      Une seule application Next.js   │
                         │                                     │
 Visiteur ──────────────▶│  Site vitrine          /            │
 Gérant et équipe ──────▶│  Tableau de bord       /app/...     │
 Client du restaurant ──▶│  Page d'établissement  /{slug}      │
 Toi (Yéboué Tech) ─────▶│  Administration        /admin/...   │
                         └───────────────┬─────────────────────┘
                                         │
                 ┌───────────────────────┼───────────────────────┐
                 ▼                       ▼                       ▼
          Firebase Auth             Firestore             Firebase Storage
            (comptes)          (toutes les données)          (photos)
```

Une seule base de code, un seul hébergement, une seule base de données. Chaque établissement est un ensemble de documents dans Firestore, jamais un site séparé.

---

## 2. Les cinq types de personnes

| Qui | Compte ? | Ce qu'il peut faire |
|---|---|---|
| **Visiteur** | Non | Lire le site vitrine, voir la démonstration, s'inscrire |
| **Client du restaurant** | Non | Voir une page d'établissement, commander seul ou à plusieurs (le panier de la table), suivre sa commande, laisser un avis |
| **Propriétaire** | Oui | Tout sur ses établissements, y compris l'abonnement et l'équipe |
| **Membre de l'équipe** | Oui | Selon son rôle : gérant, serveur ou cuisine |
| **Super-administrateur** (toi) | Oui | Tout, sur tous les établissements |

### Rôles dans un établissement

| Action | Propriétaire | Gérant | Serveur | Cuisine |
|---|:-:|:-:|:-:|:-:|
| Voir les commandes, mettre en pause | ✓ | ✓ | ✓ | ✓ |
| Accepter, refuser, dire « Prête », annuler | ✓ | ✓ | ✓¹ | ✓ |
| Dire « Servie » | ✓ | ✓ | ✓ | |
| Prendre une commande de vive voix, encaisser | ✓ | ✓ | ✓ | |
| Marquer un plat en rupture | ✓ | ✓ | ✓ | ✓ |
| Modifier le menu | ✓ | ✓ | | |
| Modifier la page (modèle, couleur, horaires) | ✓ | ✓ | | |
| Gérer les tables et les QR | ✓ | ✓ | | |
| Voir les statistiques | ✓ | ✓ | | |
| Inviter ou retirer un membre | ✓ | | | |
| Payer, changer d'offre | ✓ | | | |
| Supprimer l'établissement | ✓ | | | |

¹ Seulement si l'équipe n'a aucun compte « Cuisine » : quelqu'un doit bien répondre aux commandes. Le serveur voit alors l'écran complet, comme le gérant.

Ces gestes, et qui reçoit quelle notification, sont des règles pures dans `src/lib/orders/stations.ts`. Le serveur les vérifie à chaque action ; l'écran n'en montre que les boutons permis (§6.6).

Un compte peut appartenir à plusieurs établissements, avec un rôle différent dans chacun.

---

## 3. Les comptes

### 3.1 Le compte personnel
Un compte représente **une personne**, pas un restaurant.

- Connexion : **e-mail + mot de passe**, ou **Google**.
- Le numéro de téléphone est demandé à l'inscription comme simple information (pour WhatsApp), sans vérification par SMS : la vérification par SMS est payante chez Firebase. Elle pourra être ajoutée plus tard.
- Contenu du profil : prénom, nom, téléphone, e-mail, photo facultative, langue.
- Pages : inscription, vérification de l'e-mail, connexion, mot de passe oublié, profil, changement de mot de passe, suppression du compte.

### 3.1 bis La vérification de l'e-mail par code
Après l'inscription par e-mail, le compte n'est utilisable qu'une fois l'adresse confirmée par un **code à 6 chiffres**.

1. Le serveur tire un code au hasard, en enregistre **l'empreinte** (jamais le code lui-même) dans `emailCodes/{userId}`, avec une validité de 10 minutes.
2. Il envoie le code par e-mail, dans un message HTML aux couleurs de la marque.
3. Le gérant arrive sur `/verification` et saisit le code dans six cases.
4. Le serveur compare. Code juste : l'adresse est marquée comme vérifiée, le code est supprimé, le gérant passe à la création de son établissement. Code faux : message d'erreur, et blocage après 5 essais.
5. Un bouton « Renvoyer le code » est disponible après 60 secondes, avec un nombre limité d'envois par heure.

Firebase ne sait envoyer qu'un lien de vérification, pas un code : le code et l'e-mail sont donc gérés par notre serveur, avec un service d'envoi d'e-mails. **Choisi le 28 novembre 2026** (REPONSES.md, section K) : **Brevo**, gratuit jusqu'à 300 e-mails par jour. Gmail avait d'abord été retenu, mais Google refusait le mot de passe d'application au compte tout neuf. Tant qu'il n'y a pas de nom de domaine, l'expéditeur est une adresse Gmail vérifiée dans Brevo ; Brevo affiche alors une adresse à lui (le nom « Yéboué Tech » reste), et les réponses reviennent à l'adresse Gmail. Le domaine acheté, on l'authentifiera dans Brevo. Le blocage des adresses IP inconnues de Brevo doit rester désactivé, parce que celles de Vercel changent. Le serveur prend Brevo dès que sa clé ou son expéditeur est réglé, sinon Resend. Sans service, il écrit l'e-mail dans la console **en développement** ; **en ligne, il refuse** : un code écrit dans un journal n'arrive à personne. Un envoi raté ne fait pas planter la page : l'inscription continue, `/verification` le dit (`?envoi=rate`), la cause s'écrit dans le journal **sans jamais y recopier une clé**, et la personne peut redemander un code.

**`/api/health`** dit en un mot si les e-mails peuvent partir : clé absente, clé refusée, adresse IP bloquée, envoi pas encore activé par Brevo, expéditeur non vérifié, ou `pret` (la liste est dans REPONSES.md, section K). Le serveur contrôle ses réglages puis interroge le compte Brevo, sans envoyer d'e-mail et sans montrer aucune valeur ; la réponse est gardée cinq minutes.

Une inscription par Google saute cette étape : Google a déjà vérifié l'adresse.

**La page `/verification`** est soignée :
- six cases ; le curseur avance seul, la touche Retour recule, un code collé remplit tout d'un coup ;
- chaque chiffre saisi anime sa case ;
- code faux : les cases tremblent et se vident ;
- code juste : les cases se valident l'une après l'autre, puis le symbole de la marque s'anime avant la redirection ;
- le clavier numérique s'ouvre directement sur téléphone, et le code reçu est proposé en saisie automatique quand le téléphone le permet.

**L'e-mail** (refait le 28 novembre 2026, à la demande du fondateur) : le logo animé en tête, une image GIF (`public/email/logo.gif`, fabriquée par `node scripts/email-logo.mjs` à partir de la charte). Le symbole fait un quart de tour, comme un repère de QR Code qu'on aligne, puis l'assiette se pose et une onde en part. L'animation joue une fois et sa première image est le logo complet, parce qu'Outlook sur ordinateur n'affiche que celle-là. Le code s'affiche en six cases, comme sur `/verification`, et l'e-mail se termine par un bandeau couleur encre. Les messageries ignorent les animations écrites en CSS, sauf Apple Mail : seul le GIF bouge partout. Mise en page en tableaux, styles en ligne. Tous les e-mails de la plateforme (code, invitation, rappel d'échéance) partagent ce gabarit, dans `src/lib/email/template.ts`, et on le regarde en développement à l'adresse `/api/dev/email`.

### 3.2 Le compte super-administrateur
- C'est un compte personnel ordinaire qui porte une marque spéciale (`superAdmin`) posée **à la main, par un script**, jamais depuis l'interface.
- Cette marque est inscrite dans le jeton de connexion (« custom claim » Firebase) et vérifiée côté serveur à chaque requête vers `/admin`.
- Aucune page ne permet de se l'attribuer.
- **Chaque page, action et fichier de `/admin` appelle `requireAdmin(droit)` avant de lire quoi que ce soit** : Next.js calcule la page en même temps que son cadre, donc un contrôle posé dans le cadre seul laisse partir les données avec la redirection (faille trouvée et corrigée le 1er décembre 2026, REPONSES.md O.1). `src/lib/auth/pages.test.ts` refuse toute page privée ou action qui l'oublie.
- **Trois contrôles à chaque demande** (`src/lib/auth/admin.ts`) : le compte porte la marque *maintenant* (relue sur le compte, donc un droit retiré cesse tout de suite) ; l'appareil a été reconnu par un **code reçu par e-mail** (cookie `admin-appareil`, 30 jours, dont la base ne garde que l'empreinte) ; la connexion a **moins de 12 heures**. Sinon : `/acces-admin`, qui redemande le mot de passe ou envoie un code. Chaque nouvel appareil est annoncé par e-mail et inscrit au journal. Si l'e-mail ne part pas : `npm run admin -- adresse --prod --code` donne un code de secours.
- **Collaborateurs** : une marque `adminRole` (`support`, `sales`, `accounting`) n'ouvre qu'une partie. Qui ouvre quoi est dans `src/lib/auth/admin-roles.ts` (pur, testé). Le fondateur l'attribue depuis `/admin/securite` ; la marque `superAdmin`, elle, ne vient que du script.
- **« Entrer comme »** : le cookie `voir-comme` (établissement et rôle) montre un tableau de bord exactement comme un membre de l'équipe. Il n'a d'effet que si `getAdmin()` répond.

### 3.3 La session
1. Le navigateur se connecte auprès de Firebase Auth et reçoit un jeton.
2. Il l'envoie au serveur, qui crée un **cookie de session** sécurisé (`httpOnly`), valable 14 jours.
3. À chaque page de `/app` et `/admin`, le serveur lit ce cookie et vérifie l'identité **et** les droits.
4. Sans cookie valide : redirection vers la connexion.

---

## 4. Carte des adresses

### Site vitrine (public)
| Adresse | Contenu |
|---|---|
| `/` | Accueil, animation du téléphone |
| `/solutions/{type}` | Une page par type d'établissement, avec son propre « comment ça marche » : `restaurants`, `maquis`, `bars-lounges`, `hotels`, `residences` |
| `/en`, `/en/solutions/{type}` | Les mêmes pages en anglais |
| `/tarifs` | Offres |
| `/fonctionnement` | Comment ça marche |
| `/demo` | Lien vers l'établissement de démonstration |
| `/contact` | Formulaire, WhatsApp |
| `/mentions-legales`, `/confidentialite`, `/cgv` | Pages légales |

L'en-tête propose le changement de langue, le mode clair ou sombre, et un menu qui monte du bas de l'écran sur téléphone.

Pour l'instant, la page d'accueil réunit tout : ses sections se rejoignent par les ancres `#pour-qui`, `#fonctionnement`, `#tarifs` et `#questions`. Les pages séparées viennent à l'étape 2b.

### Comptes
| Adresse | Contenu |
|---|---|
| `/inscription` | Création du compte |
| `/verification` | Saisie du code à 6 chiffres reçu par e-mail |
| `/connexion` | Connexion |
| `/mot-de-passe-oublie` | Réinitialisation |
| `/invitation/{code}` | Accepter une invitation dans une équipe |

### Tableau de bord (connexion obligatoire)
| Adresse | Contenu |
|---|---|
| `/app` | Liste de mes établissements, ou redirection s'il n'y en a qu'un |
| `/app/nouveau` | Création guidée, premier écran : l'établissement |
| `/app/{id}/creation` | Création guidée, écrans 2 à 4 : l'apparence, la carte, l'offre |
| `/app/compte` | Mon profil |
| `/app/{id}` | Accueil : état de l'abonnement, chiffres du jour, raccourcis |
| `/app/{id}/menu` | Catégories et articles |
| `/app/{id}/commandes` | Écran de commandes en direct |
| `/app/{id}/tables` | Zones, tables, QR Codes |
| `/app/{id}/planche` | Tous les QR Codes sur une planche à imprimer |
| `/app/{id}/apparence` | Modèle, couleur, logo, couverture |
| `/app/{id}/informations` | Nom, adresse, horaires, contacts |
| `/app/{id}/statistiques` | Chiffres |
| `/app/{id}/equipe` | Membres et invitations |
| `/app/{id}/abonnement` | Offre, échéance, « J'ai payé », reçus |
| `/app/{id}/aide` | Poser une question à l'équipe, lire la réponse |

### Administration (super-administrateur)
| Adresse | Contenu |
|---|---|
| `/acces-admin` | La porte : le code reçu par e-mail, ou le mot de passe après 12 heures |
| `/admin` | Aujourd'hui : à faire, commandes en direct, à relancer, état du site |
| `/admin/test`, `/admin/test/{id}` | Mode test : de vrais restaurants d'essai |
| `/admin/etablissements` | Liste, recherche, étiquettes, corbeille, tableur |
| `/admin/etablissements/nouveau` | Préparer un restaurant pour un client |
| `/admin/etablissements/{id}` | Fiche : abonnement, mois offerts, adresse, propriétaire, notes, corbeille, « entrer comme » |
| `/admin/comptes`, `/admin/comptes/{id}` | Comptes : dépanner, fermer les connexions, bloquer, effacer, remettre ses données |
| `/admin/paiements` | Paiements annoncés à confirmer, retards, reçus, annulation, codes promo, tableur |
| `/admin/prospects` | Les restaurants démarchés |
| `/admin/messages` | Demandes d'aide, annonces |
| `/admin/statistiques` | Inscriptions, entonnoir, scans, commandes, modèles, quartiers |
| `/admin/modeles` | Proposer ou cacher un modèle |
| `/admin/reglages` | Ouverture, inscriptions, prix, délais, numéros, travaux |
| `/admin/sante` | E-mails, base, photos, notifications, sauvegarde, alarme, erreurs, verrou d'urgence |
| `/admin/journal` | Historique de toutes les actions d'administration |
| `/admin/securite` | Les appareils et les collaborateurs |

### Pages d'établissement (public)
| Adresse | Contenu |
|---|---|
| `/{slug}` | Page de l'établissement |
| `/{slug}/t/{numero}-{code}` | La même, rattachée à une table : c'est l'adresse du QR Code |
| `/{slug}/commande/{id}` | Suivi de l'addition d'une table (ou d'une commande seule, pour celles d'avant les additions) |
| `/api/table` | Le panier de la table : rejoindre, choisir, envoyer. Une adresse fixe plutôt qu'une « action » de Next.js : un téléphone resté ouvert pendant une mise en ligne continue de marcher |
| `/apercu/{modèle}` | Un modèle de page, avec un établissement d'exemple ; la couleur se change dans le bandeau |

### Autres adresses
| Adresse | Contenu |
|---|---|
| `/recu/{id}` | Le reçu d'un paiement, à montrer ou à imprimer. Son identifiant ne se devine pas ; il ne montre ni téléphone, ni e-mail |
| `/acces/{code}` | Le lien d'invitation, quand les inscriptions sont sur invitation |
| `/api/erreur` | Une page a planté sur un téléphone : on le note, sans rien de personnel |

### Page interne
| Adresse | Contenu |
|---|---|
| `/charte` | La charte d'interface : couleurs, polices, logo, composants. Visible en développement seulement. |

**Adresses réservées.** Un établissement ne peut pas choisir un identifiant qui existe déjà comme page : `app`, `admin`, `api`, `tarifs`, `connexion`, `inscription`, `demo`, `contact`, etc. La liste est tenue dans un seul fichier et vérifiée à la création. Un test s'assure que chaque dossier de page de `src/app` y figure.

---

## 5. Les données (Firestore)

```
users/{userId}
establishments/{estId}
    members/{userId}
    categories/{categoryId}
    items/{itemId}
    zones/{zoneId}
    tables/{tableId}
    tabs/{tabId}
    orders/{orderId}
    pushDevices/{deviceId}
    reviews/{reviewId}
    stats/{yyyy-mm-dd}
slugs/{slug}
invitations/{code}
emailCodes/{userId}
payments/{paymentId}
paymentClaims/{claimId}
promos/{CODE}
prospects/{prospectId}
helpRequests/{requestId}
announcements/{announcementId}
settings/site, settings/counters, settings/founder
adminFiles/{estId}
adminTeam/{userId}
adminDevices/{empreinte}
adminPush/{deviceId}
platformStats/{yyyy-mm-dd}
siteErrors/{empreinte}
adminLogs/{logId}
```

### `emailCodes/{userId}`
`codeHash`, `expiresAt`, `attempts`, `lastSentAt`, `sentCount`. Supprimé dès que le code est validé.

### `users/{userId}`
| Champ | Rôle |
|---|---|
| `firstName`, `lastName`, `phone`, `email`, `photoUrl` | Profil |
| `locale` | Langue de l'interface |
| `establishmentIds` | Liste des établissements dont il est membre (pour un affichage rapide) |
| `createdAt` | Date de création |

### `establishments/{estId}`
| Champ | Rôle |
|---|---|
| `name`, `slug`, `type` | Nom, identifiant d'adresse, type (`restaurant`, `maquis`, `bar`, `hotel`, `residence`) |
| `ownerId` | Propriétaire |
| `description`, `address`, `district`, `city` | Présentation |
| `phone`, `whatsapp` | Contacts |
| `hours` | Horaires par jour |
| `logoUrl`, `coverUrl` | Images |
| `template`, `accentColor` | Modèle et couleur principale (celle du QR Code) |
| `theme` | Couleurs libres, dégradés et polices choisis par le gérant (section 10.1). `null` ou absent : ceux du modèle |
| `languages` | Langues actives (`fr`, `en`) |
| `published` | Page en ligne ou non |
| `subscription` | Voir section 8 |
| `createdAt`, `updatedAt` | Dates |

### `members/{userId}`
`role` (`owner`, `manager`, `waiter`, `kitchen`), `addedAt`, `addedBy`.

### `categories/{categoryId}`
`name` (`{fr, en}`), `position`, `visible`.

### `items/{itemId}`
| Champ | Rôle |
|---|---|
| `categoryId` | Catégorie |
| `name`, `description` | Textes, par langue |
| `price` | Prix en FCFA, nombre entier |
| `photo` | Deux adresses : vignette et grande image |
| `available` | Faux = en rupture |
| `position` | Ordre d'affichage |
| `tags` | Par exemple « épicé », « végétarien » |
| `schedule` | Facultatif : jours et heures d'affichage (plat du jour, promotion) |

### `zones/{zoneId}` et `tables/{tableId}`
Zone : `name`, `position`. Table : `zoneId`, `number`, `label`, `code`, `openTabs` (les additions ouvertes à cette table). Pour un hôtel, la « table » est une chambre.

Le **code** (6 caractères tirés au hasard) est dans l'adresse du QR Code : `/{slug}/t/12-k3f9x2`. Sans lui, pas de commande sur place : une adresse de table ne se devine pas. Le gérant peut en changer, table par table ; l'ancien QR Code cesse alors de marcher.

### `tabs/{tabId}`
L'addition d'une table : le panier que tous ceux qui sont à table remplissent, puis les commandes envoyées. L'identifiant est tiré au hasard : qui ne le connaît pas ne lit pas l'addition.

| Champ | Rôle |
|---|---|
| `tableId`, `label` | La table. Une deuxième addition à la même table s'appelle « Table 4 bis » |
| `status` | `open`, puis `paid` |
| `guests` | Les personnes, par clé : `rank` (« Personne 2 »), `name` (facultatif, **effacé quand l'addition est payée**), `device` (l'empreinte du téléphone qui choisit pour elle), `friend` (un ami sans téléphone), `touchedAt` |
| `draft` | Le panier pas encore envoyé : pour qui → quel article → combien. La clé `all` : « à partager » |
| `notes` | Les remarques, par personne |
| `orders` | Les commandes envoyées, dans l'ordre |
| `requests` | Les numéros des derniers envois : un envoi répété ne part pas deux fois |
| `total`, `dishes` | Ce qui est à payer, commandes refusées et annulées déduites |
| `returned` | Une commande refusée ou annulée est revenue dans le panier : par qui, et pourquoi. Effacé à l'envoi suivant |
| `strangers` | De nouveaux clients ont dit ne pas être de cette addition : l'écran demande au personnel si elle est payée |
| `rev` | Compte les changements : un téléphone ne revient jamais à un état plus ancien |
| `createdAt`, `touchedAt`, `orderedAt`, `paidAt`, `sentBy` | Horodatages, et la personne qui a envoyé en dernier |

### `orders/{orderId}`
| Champ | Rôle |
|---|---|
| `tableId`, `tableLabel`, `tabId` | Origine. Sans `tabId` : une commande d'avant les additions |
| `by`, `sentBy` | `guest` ou `staff` (prise de vive voix par le serveur) ; la personne qui a envoyé |
| `lines` | Liste : article, nom **copié**, prix **copié**, quantité, `who` (pour qui, ou `all`), `added` (rajouté avant que la commande soit acceptée) |
| `notes` | Les remarques, par personne ; `note` les réunit, sans les prénoms |
| `total` | Calculé par le serveur |
| `status` | Voir section 9 |
| `createdAt`, `updatedAt` | Horodatages |
| `cancelledBy` | `guest` si le client l'a annulée lui-même, `staff` sinon |
| `nudgedAt`, `nudges` | La dernière relance du client, et leur nombre (3 au plus) |

L'identifiant d'une commande est **tiré au hasard par le téléphone** (UUID) au moment d'envoyer. Si la réponse se perd en route et que le client renvoie, le serveur reconnaît l'identifiant : la commande n'est écrite, et comptée, qu'une fois.

Le nom et le prix sont copiés dans la commande : si le gérant change un prix le lendemain, les anciennes commandes restent exactes.

### `stats/{yyyy-mm-dd}`
Un document par jour : `scans`, `orders`, `revenue`, `scansByHour`, `scansByTable`, `itemViews`, `itemOrders`. Mis à jour par incrément, jamais recalculé.

### `pushDevices/{deviceId}`
Un appareil du personnel qui reçoit les notifications : `userId`, `endpoint`, `p256dh`, `auth`, `label`, `createdAt`. L'identifiant est l'empreinte de `endpoint`. Supprimé quand le membre quitte l'équipe, ou quand le service de notifications dit que l'appareil n'existe plus.

### `slugs/{slug}`
`establishmentId`. Sert à garantir qu'un identifiant n'est attribué qu'une fois et à retrouver l'établissement depuis l'adresse. Quand un établissement change d'identifiant, l'ancien reste en place avec un champ `redirectTo`.

### `invitations/{code}`
`establishmentId`, `role`, `email`, `expiresAt`, `usedAt`.

### `payments/{paymentId}`
`establishmentId`, `amount`, `plan`, `months`, `method` (`wave`, `orange`, `mtn`, `moov`, `cash`, `geniuspay`), `reference`, `recordedBy`, `createdAt`.

### `adminLogs/{logId}`
`adminId`, `adminName`, `action`, `targetId`, `details`, `before`, `after`, `createdAt`.

### Ce qui sert à l'administration
| Collection | Contenu |
|---|---|
| `paymentClaims` | « J'ai payé » : offre, durée, montant **calculé par le serveur**, moyen, référence, code promo, `status` |
| `payments` | En plus : `number` (le reçu, « YT-2026-0007 »), `listPrice`, `discount`, `promo`, `until`, `before` et `after` (l'abonnement, pour pouvoir annuler), `voidedAt`, `voidReason` |
| `settings/site` | Les réglages (section 7 bis). `counters` : le rang des reçus. `founder` : à qui écrire |
| `adminFiles` | Notes, étiquettes et lien de reprise d'un établissement. À part, parce que l'établissement, lui, part chez le gérant |
| `platformStats` | Une journée finie, tous établissements réunis : additionnée une fois, gardée |
| `siteErrors` | Une erreur et son nombre de fois. Les adresses, les numéros et les codes en sont retirés |
| `adminDevices`, `siteErrors`, `platformStats` | Pas sauvegardés : ils se refont tout seuls |

Sur `establishments` : `schedule` et `pausedUntil` (section 6.12), `test` (restaurant d'essai : jamais compté, `noindex`) et `deletedAt` (corbeille). Sur `subscription` : `early` (inscrit avant l'ouverture) et `offered` (période offerte). Sur `users` : `blocked` et `sessionsFrom` (les connexions plus anciennes sont fermées).

---

## 6. Les parcours, étape par étape

### 6.1 Inscription et mise en ligne
1. `/inscription` : prénom, nom, téléphone, e-mail, mot de passe (ou Google).
2. Création du compte Firebase Auth, du document `users`, du cookie de session.
3. Envoi du code, puis `/verification` (voir 3.1 bis). Tant que l'adresse n'est pas vérifiée, toute page de `/app` renvoie ici.
4. Redirection vers `/app/nouveau`, un assistant en quatre écrans :
   1. **L'établissement** : nom, type, quartier, WhatsApp. L'identifiant d'adresse est proposé automatiquement et sa disponibilité vérifiée en direct.
   2. **L'apparence** : modèle, couleur, logo, couverture.
   3. **Le menu** : une première catégorie et quelques plats. Un bouton propose de partir d'un menu d'exemple à modifier.
   4. **La publication** : aperçu, puis « Mettre en ligne ».
5. À la validation, **en une seule opération indivisible** : création de l'établissement, du membre `owner`, de la réservation dans `slugs`, et démarrage de l'essai (14 jours, offre complète).
6. Arrivée sur `/app/{id}` avec le QR prêt à télécharger.

L'assistant enregistre à chaque écran : si le gérant ferme la page, il reprend où il s'était arrêté.

### 6.2 Modifier le menu
1. Le gérant modifie un article dans `/app/{id}/menu`.
2. Le serveur vérifie son rôle, valide les données, enregistre.
3. Le serveur **vide le cache** de la page de cet établissement.
4. Au scan suivant, la page est reconstruite avec les nouvelles données.

La rupture de stock suit le même chemin, avec un bouton accessible en un geste.

### 6.3 Ajouter une photo
1. Le gérant choisit une photo sur son téléphone.
2. Le navigateur la **réduit et la convertit** en deux fichiers WebP : une vignette (400 px) et une grande (1 200 px).
3. Les deux sont envoyés dans Firebase Storage, sous `establishments/{estId}/items/{itemId}/`.
4. Leurs adresses sont enregistrées dans l'article.

La réduction côté navigateur évite d'envoyer 5 Mo sur une connexion lente et dispense de tout traitement payant côté serveur.

### 6.4 Tables et QR Codes
1. Dans `/app/{id}/tables`, le gérant crée des zones et indique un nombre de tables par zone.
2. La plateforme crée les documents `tables`.
3. Les QR ne sont **pas stockés** : ils sont dessinés à la demande à partir de l'adresse.
4. Téléchargements proposés : QR général (SVG, PNG), affiche A5 avec logo, planche PDF de toutes les tables avec étiquettes.

### 6.5 Le client consulte et commande
1. Scan de `/{slug}/t/12-k3f9x2` (numéro et code de la table). Code faux ou absent : la carte s'ouvre sans la commande sur place.
2. Le serveur trouve l'établissement par `slugs`, vérifie qu'il est publié et que son abonnement le permet, et renvoie la page depuis le cache.
3. Un court signal part vers le serveur pour compter le scan (table, heure).
4. **Le panier de la table** (décidé le 30 novembre 2026, REPONSES.md M.7 et M.8). Tous les téléphones qui scannent le même QR remplissent le même panier (`tabs`), et se voient en direct. Rien ne part en cuisine avant l'envoi. Seul à table, les gestes sont les mêmes qu'avant.
   - Un téléphone qui scanne **regarde** ; il ne compte comme une personne que s'il choisit, ou si sa page est ouverte pendant qu'un autre choisit. Qui lit la carte et s'en va ne laisse donc pas de fantôme à la table, et un scan n'écrit rien dans la base.
   - Il rejoint le panier **sans question** si rien n'est encore parti et s'il n'y en a qu'un. Sinon, et seulement s'il n'en fait pas déjà partie : « Êtes-vous avec eux ? », avec la liste des additions et « Non, je viens d'arriver ». Cette réponse prévient le personnel que « Payée » a peut-être été oublié.
   - « Pas avec eux ? » sépare un panier, tant que rien n'est parti.
   - Le nombre de personnes n'est demandé à personne. Les prénoms sont facultatifs (« Personne 2 »). Un ami sans téléphone : un autre choisit pour lui. Un plat peut être « à partager ».
   - Chacun peut corriger tout le panier, comme sur un carnet posé au milieu de la table : un téléphone éteint ne bloque personne.
   - Hors connexion, les choix restent sur le téléphone et partent dès qu'elle revient.
5. **N'importe qui envoie pour toute la table.** Le téléphone prévient une fois si quelqu'un choisit encore (un geste dans les 15 dernières secondes) ou n'a rien choisi. Le navigateur n'envoie que des identifiants et des quantités, avec un numéro d'envoi tiré au hasard : renvoyé deux fois, l'envoi ne compte qu'une fois. Deux personnes envoient au même instant : un seul envoi part, l'autre téléphone le dit.
6. Le serveur relit les prix dans la base, vérifie la disponibilité, calcule le total, crée la commande, met à jour l'addition et les statistiques, d'un seul tenant. Si la commande précédente n'est **pas encore acceptée**, l'ajout la rejoint (marqué « ajouté ») ; sinon c'est un « complément », sur la même addition.
7. Le client est envoyé sur `/{slug}/commande/{id}` et voit l'état évoluer en direct, sa part, et le total de la table. Tant que personne n'a accepté, la page dit « En attente de confirmation », jamais « reçue ». Au bout de 2 minutes, elle relance le personnel une fois d'elle-même et invite le client à faire signe à un serveur ; il peut relancer encore deux fois.
8. Tant que personne n'a accepté, la table peut **annuler** elle-même. Annulée par la table ou refusée par le personnel, la commande revient dans le panier : on corrige et on renvoie, sans tout retaper.

**Le navigateur n'envoie jamais de prix** : il pourrait les falsifier.

### 6.6 Le personnel traite la commande
1. `/app/{id}/commandes` écoute en direct les commandes du jour.
2. Nouvelle commande : carte en tête de liste, et une sonnerie qui **se répète toutes les 5 secondes jusqu'à ce que quelqu'un réponde**. Les navigateurs interdisent le son sans geste préalable : le premier toucher n'importe où sur la page l'active, et un grand bandeau le demande tant que ce n'est pas fait. Le titre de l'onglet annonce la commande, et l'écran reste allumé.
3. **Notifications** : chaque membre peut recevoir les commandes sur son téléphone, même verrouillé (Web Push, gratuit). Sur iPhone, il faut d'abord ajouter le site à l'écran d'accueil. Le serveur signe et chiffre lui-même les messages (`src/lib/push`), avec une clé secrète `PUSH_PRIVATE_KEY` ; sans elle, le bouton ne s'affiche pas.
4. **Coupure d'Internet** : l'écran la voit (le navigateur, et la base qui répond depuis son cache), affiche un grand bandeau rouge avec l'heure, fait sonner une alerte, et se rebranche tout seul.
5. **Une carte par addition** : la table, les personnes, chaque commande avec ses boutons, le total, « Partager » (la part de chacun, ou des parts égales), « + Ajouter » et « Payée ». Les tables servies qui n'ont plus qu'à payer passent dans « À table ». En tête : le nombre de tables ouvertes et la somme à encaisser.
6. **« + Ajouter » et « + Table »** : ce qui est commandé de vive voix entre dans la même addition, même à une table où personne n'a de téléphone. Sans cela, le total serait faux.
7. **« Payée »** ferme l'addition et efface les prénoms ; la table redevient libre. Touchée par erreur : « Rouvrir » (15 minutes). Une commande pas encore servie reste affichée jusqu'à « Servie ».
8. Le personnel fait avancer la commande d'un geste. Chaque changement est horodaté.
9. **Un écran par poste** (décidé le 9 décembre 2026), à la même adresse :
   - **Cuisine** : des bons de commande, sans aucun prix. « Nouvelles » (Accepter, Refuser), « En préparation » (Prête, Annuler), puis « Prêtes » qui attendent le serveur, sans bouton. Elle ne voit ni « Payée », ni « + Ajouter », ni « + Table ».
   - **Serveur** : « À servir » en tête (les commandes prêtes, avec « Servie »), puis les additions avec « + Ajouter », « Partager » et « Payée », et « + Table ». Il voit où en est chaque commande, sans pouvoir l'accepter ni la dire prête.
   - **Propriétaire et gérant** : tout, comme avant. Un serveur aussi, quand l'équipe n'a pas de compte « Cuisine ».
10. **Qui est prévenu** : une commande d'un client (nouvelle, complétée, relancée, annulée) sonne en cuisine et chez le propriétaire et le gérant ; chez tout le monde s'il n'y a personne en cuisine. Une commande prise de vive voix prévient les mêmes, sauf celui qui l'a prise. « Prête » prévient les serveurs ; le propriétaire et le gérant s'il n'y a pas de serveur. Sur l'écran ouvert, la cuisine entend la sonnerie qui insiste ; le serveur entend une note à chaque plat prêt.

### 6.7 Commande à emporter par WhatsApp
Aucune commande n'est enregistrée. Le panier est transformé en texte, et le client est envoyé vers `wa.me/{numéro}` avec le message prérempli. Seul un compteur de statistiques est incrémenté.

### 6.8 Inviter un membre de l'équipe
1. Le propriétaire saisit un e-mail et un rôle dans `/app/{id}/equipe`.
2. Création d'une invitation valable 7 jours ; le lien `/invitation/{code}` est à partager par WhatsApp ou par e-mail.
3. L'invité crée son compte ou se connecte, puis rejoint l'équipe.

### 6.9 Payer et renouveler (phase manuelle)
1. `/app/{id}/abonnement` affiche l'offre, l'échéance, les prix et les instructions : numéro Wave / Orange Money et référence à indiquer.
2. Le gérant choisit l'offre et la durée, voit le prix exact (remise et code promo compris) et le numéro où l'envoyer, paie, puis touche « J'ai payé » avec la référence. Cela crée un `paymentClaims` et te prévient.
3. Dans `/admin/paiements`, tu confirmes ou tu refuses avec une raison, qu'il lit dans son espace. Tu peux aussi enregistrer un paiement toi-même depuis la fiche.
4. En **une seule transaction** (`payEstablishment`) : le paiement reçoit son numéro, l'abonnement **relu à cet instant** est prolongé, l'annonce est fermée, le code promo est compté. Deux confirmations au même instant n'encaissent qu'une fois. Le reçu part par e-mail.
5. Une erreur se **barre**, elle ne s'efface pas. Si l'abonnement n'a pas bougé depuis, il revient où il était.

### 6.10 Ton travail quotidien dans l'administration
- Voir les essais qui se terminent et les abonnements qui expirent dans les 5 jours, avec un bouton qui ouvre WhatsApp sur un message de rappel prérempli.
- Enregistrer les paiements.
- Suspendre ou réactiver un établissement.
- Ouvrir le tableau de bord d'un gérant pour l'aider, chaque ouverture étant inscrite au journal.
- **Préparer un restaurant pour un client**, puis le lui remettre par `/invitation/{code}` (rôle `owner`, 30 jours, une fois) : il crée son compte avec son propre mot de passe, devient propriétaire, et ses jours d'essai commencent.
- **Effacer** : `src/lib/db/purge.ts` refuse tout ce qui n'est ni un restaurant de test, ni un établissement resté 30 jours à la corbeille. Un effacement voulu passe par `expectDrop()`, pour que l'alarme ne le prenne pas pour une attaque.

### 6.12 Les heures de commande et la pause
- **Heures** (`schedule`, `src/lib/orders/hours.ts`, pur et testé) : un créneau par jour, du lundi au dimanche ; une fermeture avant l'ouverture passe minuit (un bar jusqu'à 2 h). Sans heures : à toute heure. Abidjan vit à l'heure universelle : l'heure du serveur est celle du restaurant. Le texte des horaires de la page est fait à partir d'elles, en français et en anglais.
- **Pause** (`pausedUntil`) : 15 min, 30 min, 1 h, ou jusqu'à ce qu'on rouvre, depuis l'écran des commandes, par toute l'équipe. Elle finit toute seule.
- **Effet** (`publicView`) : la carte reste lisible, avec un bandeau qui dit quand cela reprend. À table, le panier se remplit, mais `/api/table` refuse l'envoi (`resting`) ; la commande WhatsApp, elle, n'est pas proposée. Le personnel peut toujours ajouter une commande de vive voix.

### 6.11 Le mode test
De **vrais** établissements, sur le vrai site et la vraie base, marqués `test`. Leur adresse commence par « essai- ». Dix au plus. On y change le modèle et l'état de l'abonnement d'une touche (`src/lib/billing/test-states.ts`), on y envoie des commandes par le même chemin qu'un téléphone (`joinTab`, `sendTab`, `notifyStaff`), on les remet à zéro, on les efface. Aucune de ces actions ne marche sur un vrai client : c'est la base qui refuse.

---

## 7. Les offres

Les offres sont décrites dans **un seul fichier de configuration**, `src/config/plans.ts`. Leurs prix, leurs accès et les délais s'y trouvent comme **valeurs de départ** ; le fondateur les change dans `/admin/reglages` (section 7 bis).

| | Menu | Menu + Commande |
|---|:-:|:-:|
| Prix par mois | 10 000 F | 25 000 F |
| Page, modèle, couleur | ✓ | ✓ |
| Articles et photos illimités | ✓ | ✓ |
| QR général | ✓ | ✓ |
| Commande à emporter par WhatsApp | ✓ | ✓ |
| Statistiques de scans | ✓ | ✓ |
| QR par table | | ✓ |
| Commande sur place et écran de commandes | | ✓ |
| Avis et fidélité | | ✓ |
| Statistiques de ventes | | ✓ |
| Membres de l'équipe | 2 | 10 |

Durées : 1, 3, 6 ou 12 mois, avec remise croissante **(taux à fixer)**.

Partout dans le code, une seule fonction répond à la question « cet établissement a-t-il droit à cette fonction ? ». Aucune page ne teste elle-même le nom de l'offre.

Le prix à payer se calcule dans `src/lib/billing/quote.ts` (pur, testé) : la remise de la durée d'abord, le code promo ensuite, arrondi au multiple de 5 F inférieur. L'écran du gérant et le serveur utilisent la même fonction ; c'est le serveur qui décide.

### 7 bis. Les réglages du site
`src/lib/settings/types.ts` dit leur forme et leurs valeurs de départ ; `src/lib/settings/load.ts` les lit. Ils sont **en cache** (étiquette `SETTINGS_TAG`) : les lire ne coûte rien à la page d'un restaurant. Relus champ par champ, une valeur abîmée laisse la place à celle de départ ; si la base ne répond pas, le site continue avec elles. Les règles d'abonnement restent pures : elles reçoivent les délais en paramètre (`Delays`), les pages leur passent `await getCatalog()`.

- **Ouverture** : avant `openingAt`, un essai ne commence que ce jour-là (`early`) ; si la date change, `moveEarlyTrials` les déplace.
- **Inscriptions** : ouvertes, sur invitation (`/acces/{code}`), fermées. Rejoindre une équipe ou reprendre un restaurant préparé reste toujours possible.
- **En travaux** : `editor()` refuse les modifications des gérants. Les cartes et les commandes continuent.

---

## 8. Le cycle de l'abonnement

Champ `subscription` de l'établissement : `plan`, `trialEndsAt`, `periodEndsAt`, `suspended`.

L'état n'est **pas stocké** : il est calculé à partir des dates à chaque lecture. Aucune tâche programmée n'est donc nécessaire, et l'état ne peut pas être faux.

```
 Inscription
     │
     ▼
 ┌────────┐  paiement   ┌────────┐
 │ ESSAI  │────────────▶│ ACTIF  │◀──────────────┐
 │ 14 j   │             └───┬────┘               │
 └───┬────┘                 │ échéance dépassée  │ paiement
     │ fin de l'essai       ▼                    │
     │                  ┌────────┐               │
     └─────────────────▶│ GRÂCE  │───────────────┤
                        │  5 j   │               │
                        └───┬────┘               │
                            ▼                    │
                        ┌────────┐               │
                        │ LIMITÉ │───────────────┤
                        │  30 j  │               │
                        └───┬────┘               │
                            ▼                    │
                        ┌────────────┐           │
                        │ HORS LIGNE │───────────┘
                        └────────────┘
```

| État | Page de l'établissement | Tableau de bord |
|---|---|---|
| **Essai** | Complète, **toutes les fonctions ouvertes quelle que soit l'offre choisie** | Complet, avec le nombre de jours restants |
| **Actif** | Selon l'offre | Selon l'offre |
| **Grâce** | Inchangée (après un essai, tout reste donc ouvert) | Bandeau « Abonnement expiré, renouvelez » |
| **Limité** | Menu visible, commande désactivée | Lecture seule, sauf la page Abonnement |
| **Hors ligne** | Message « Menu momentanément indisponible » | Lecture seule, sauf la page Abonnement |
| **Suspendu** (décision manuelle) | Comme hors ligne | Message invitant à te contacter |

Les données ne sont jamais supprimées automatiquement. Un paiement remet tout en marche immédiatement.

---

## 9. Le cycle d'une commande

```
 NOUVELLE ──▶ ACCEPTÉE ──▶ PRÊTE ──▶ SERVIE
     │            │
     ▼            ▼
  REFUSÉE      ANNULÉE
```

| État (`status`) | Qui le déclenche | Ce que voit le client |
|---|---|---|
| `new` | Le client valide | « Commande envoyée » |
| `accepted` | La cuisine | « En préparation » |
| `ready` | La cuisine | « Prête » |
| `served` | Le serveur | « Bon appétit » |
| `rejected` | La cuisine, avec un motif | « Commande refusée » et le motif |
| `cancelled` | Le client tant qu'elle est `new`, la cuisine une fois acceptée | « Commande annulée » |

Le propriétaire et le gérant peuvent tout faire (§2).

On n'avance que dans le sens des flèches ; le serveur refuse tout autre changement.

### Le cycle d'une addition

```
 PANIER ──▶ COMMANDES ──▶ PAYÉE
 (draft)    (orders)      (paid)
```

Comme pour l'abonnement, ce qui dépend du temps n'est **pas stocké**, il est calculé :

| Depuis le dernier geste | Pour les clients | Pour le personnel |
|---|---|---|
| Panier jamais envoyé, plus de 30 minutes | N'est plus proposé aux nouveaux téléphones ; ceux qui y étaient le gardent | Ne voit jamais un panier pas envoyé |
| Addition commandée, plus de 4 heures | La table redevient libre | L'addition passe dans « À encaisser » : rien n'est perdu |
| Un téléphone de cette addition revient, dans les 12 heures | On lui demande s'il la continue ; elle se rouvre | Elle redevient une table ouverte |

Une seule date compte : celle du dernier geste (un choix, un envoi, un ajout du serveur). La minuterie ne coupe donc jamais une table en plein repas.

---

## 10. Les modèles de page

- Chaque modèle est un composant React rangé dans un dossier, inscrit dans un registre.
- **Tous reçoivent exactement les mêmes données** (établissement, catégories, articles, table). Un modèle ne lit jamais la base lui-même.
- La couleur choisie est transmise comme variable CSS ; le modèle en déduit ses teintes.
- Le panier, la fiche d'un article et le suivi de commande sont des éléments **communs** à tous les modèles : on ne les réécrit pas six fois.
- Ajouter un modèle = ajouter un dossier et une ligne dans le registre.

### 10.1 Les couleurs libres et les polices (décidées le 29 novembre 2026)

Le gérant règle, dans **Apparence**, tout ce qui se voit sur sa page. Les deux offres y ont droit.

| Réglage | Ce qu'il change |
|---|---|
| **Couleur principale** (`accentColor`) | Boutons, prix, traits. C'est aussi celle du QR Code. |
| **Bandeau, fond, cartes, texte, seconde couleur** (`theme.colors`) | Le reste de la page. Absents : le modèle les déduit de la couleur principale, **fond compris**. |
| **Dégradés** (`theme.gradients`) | Le fond, le bandeau du haut et les boutons : deux ou trois couleurs et une direction. **Aucun modèle n'en a d'office** : c'est toujours un choix du gérant. |
| **Polices** (`theme.fonts`) | Une pour les titres, une pour les textes, dans une liste choisie (`src/config/fonts.ts`). Absentes : celles du modèle. |

- **Le calcul est en un seul endroit**, `src/lib/theme/style.ts` : il transforme ces réglages en variables CSS. Un modèle ne lit que ces variables, jamais les réglages.
- **Le garde-fou.** Un texte posé sur un fond garde un contraste d'au moins 4,5. Si le gérant choisit deux couleurs trop proches, le texte est foncé ou éclairci ; si un dégradé va du très clair au très foncé, il est adouci. L'écran Apparence le dit, il ne refuse jamais.
- **Les vingt modèles ont une `palette`** dans `src/config/templates.ts` : on peut tout y changer (un test le vérifie). Un modèle futur sans palette garderait la seule couleur principale, et l'écran n'y montrerait pas les réglages sans effet.
- **Le poids.** Le téléphone du client ne télécharge que les polices choisies (deux fichiers au plus), hébergées chez nous. Les noms de la liste, dans l'écran Apparence, s'affichent avec des extraits de police de quelques Ko.
- **L'aperçu** de l'écran Apparence change sans se recharger : l'écran envoie les variables à la page d'aperçu, qui n'écoute que son propre site.

---

## 11. Rapidité et coût

| Mécanisme | Effet |
|---|---|
| Page d'établissement rendue par le serveur et **mise en cache par établissement** | Mille scans ne coûtent qu'une lecture de la base |
| Cache vidé à chaque modification du menu | Le client voit toujours la bonne version |
| Photos en WebP, deux tailles, chargées quand elles approchent de l'écran | Page utilisable en 3G |
| Animations chargées après l'affichage | Sur la page d'établissement, la carte se lit d'abord ; GSAP n'est téléchargé qu'ensuite, et rien n'est caché en l'attendant. |
| Statistiques par incrément dans un document par jour | Lecture des chiffres en une seule requête |
| Écoute en direct limitée aux commandes du jour | Peu de lectures |
| Sur les pages de table, le module d'écoute en direct (110 Ko) | Chargé une seule fois, après l'affichage de la carte. Sans lui (connexion trop faible, économie de données), le panier marche quand même : il se met à jour à chaque geste |
| Alerte de budget Firebase | Aucune mauvaise surprise |

Objectif : moins de 150 Ko hors photos pour la page d'établissement.

---

## 12. Sécurité

### Principe
**Toute écriture passe par le serveur.** Le navigateur ne modifie jamais Firestore ni Storage directement.

### Règles Firestore
| Donnée | Lecture directe par le navigateur | Écriture directe |
|---|---|---|
| `orders` d'un établissement | Membres de cet établissement | Interdite |
| `tabs` d'un établissement | Membres de cet établissement | Interdite |
| Une commande ou une addition précise, par son identifiant | Tout le monde (l'identifiant est impossible à deviner) | Interdite |
| Tout le reste | Interdite | Interdite |

Le navigateur n'a besoin d'un accès direct que pour le temps réel des commandes et des additions. Tout le reste est lu et écrit par le serveur, qui contrôle les droits.

### Règles Storage
**Où** (`src/lib/storage/photos.ts`, décidé le 4 décembre 2026, REPONSES.md O.9) : chez **Vercel Blob**, dans un espace **privé**, tant que Firebase n'a pas de forfait Blaze (Google refuse les cartes prépayées) ; chez Firebase Storage ensuite, et toujours sur l'émulateur en local. Le choix se fait tout seul : Vercel dès que `BLOB_READ_WRITE_TOKEN` ou `BLOB_STORE_ID` existe. Une photo a toujours l'adresse du site (`/api/photo/…`) : changer d'endroit, c'est recopier les fichiers sous les mêmes noms, sans toucher à une carte. Vercel gratuit : 1 Go rangé et 1 000 photos ajoutées par mois ; au-delà, il bloque 30 jours. Le compteur (`settings/counters.photos`) s'affiche dans « Santé du site ».

Storage est fermé au navigateur, en lecture comme en écriture. L'envoi passe par le serveur (`/api/upload`), qui vérifie la session, le rôle, le type et la taille du fichier ; la lecture passe par lui aussi (`/api/photo/…`), avec une mise en cache d'un an puisqu'un fichier ne change jamais.

### Contrôles côté serveur, à chaque action
1. La session est-elle valide ?
2. Cette personne est-elle membre de cet établissement ?
3. Son rôle autorise-t-il cette action ?
4. L'offre de l'établissement inclut-elle cette fonction ?
5. Les données reçues sont-elles valides (schémas Zod) ?

### Protection des points ouverts au public
- Panier de la table : 150 gestes par minute et par téléphone, 1 500 par connexion ; 30 personnes par addition, 50 unités par article. Un téléphone ne touche qu'à une addition dont il fait partie, à la table dont il a le code.
- Création de commande : 6 par minute et par **téléphone** (un identifiant au hasard, dans un cookie), 12 par table, 90 par connexion. Pas par connexion seule : toutes les tables d'un même Wi-Fi, et une foule d'abonnés mobiles, partagent la même adresse.
- Comptage des scans : limité par connexion.
- Commande sur place : il faut le code de la table, celui du QR Code.
- Création de commande : refusée si l'établissement n'a pas l'offre requise, si un article est indisponible ou si le panier est anormalement gros.

### Sauvegarde, alarme et verrou (ajout du 22 novembre 2026, REPONSES.md section J)
- **Sauvegarde** : chaque nuit, GitHub copie toute la base et la liste des comptes, chiffrées (AES-256-GCM), gardées 30 jours (`scripts/sauvegarde.mjs`, `.github/workflows/sauvegarde.yml`). Restauration : `scripts/restauration.mjs`.
- **Alarme** : toutes les 5 minutes, GitHub appelle `/api/surveillance`, protégée par un secret. Le site compte les documents de chaque collection ; une chute anormale pose le verrou, puis prévient par Telegram ou WhatsApp.
- **Verrou** (`system/lock`) : toute fonction de `src/lib/db` qui écrit commence par `assertWritable()`, et un test refuse celles qui l'oublient. Base verrouillée : tout reste lisible, rien ne s'écrit. Levée : `scripts/verrou.mjs --lever`.
- Une nouvelle sous-collection rangée ailleurs que sous un établissement doit être ajoutée à `scripts/sauvegarde.mjs` (`WITH_SUBCOLLECTIONS`). Une nouvelle collection doit être ajoutée à la liste de l'alarme (`src/lib/security/watch.ts`).

### Divers
- Les clés secrètes ne sont jamais envoyées au navigateur, ni écrites dans le dépôt (il est public) : elles ne vivent que dans les réglages de Vercel et les secrets de GitHub.
- Toute action d'administration est inscrite dans `adminLogs`.
- Les mots de passe sont gérés par Firebase Auth, jamais par nous.

---

## 13. Le paiement, prévu pour changer

Tout le paiement passe par un seul module avec deux fonctions : **demander un paiement** et **confirmer un paiement**.

| Phase | Fonctionnement |
|---|---|
| **Maintenant : manuel** | « Demander » affiche les instructions Wave / Orange Money. « Confirmer » est déclenché par toi dans l'administration. |
| **Plus tard : GeniusPay** | « Demander » ouvre la page de paiement GeniusPay. « Confirmer » est déclenché par leur notification automatique, reçue sur `/api/payments/webhook` et vérifiée par signature. |

Dans les deux cas, la suite est identique : création du document `payments` et prolongation de la période. Le reste de l'application ne sait pas quel fournisseur est utilisé.

---

## 14. Organisation du code

```
src/
  app/
    (marketing)/            site vitrine, en français
    en/                     site vitrine, en anglais (mêmes composants, autres textes)
    (acces)/                connexion, inscription : une même scène qui bascule de l'une à l'autre
    (auth)/                 vérification, mot de passe oublié, invitation ; les actions de compte (actions.ts)
    app/                    tableau de bord
      [estId]/
        menu/  commandes/  tables/  apparence/
        informations/  statistiques/  equipe/  abonnement/
    admin/                  administration
    [slug]/                 page d'établissement
      t/[table]/
      commande/[orderId]/
    apercu/[template]/      aperçu d'un modèle, sans compte
    api/
      scan/                 comptage des scans
      table/                le panier de la table
      upload/               envoi d'une photo
      photo/                lecture d'une photo
      dev/seed/             établissement de démonstration (émulateurs seulement)
      payments/webhook/     notifications de paiement (plus tard)
    charte/                 charte d'interface (développement seulement)
    globals.css             la charte : couleurs, rayons, ombres, styles de texte
  assets/
    photos/                 photos d'illustration du site vitrine, et SOURCES.md qui note d'où elles viennent
  components/
    brand/                  le logo, le cadre de visée
    ui/                     boutons, champs, fenêtres (base Radix, restylée)
    marketing/              sections du site vitrine, téléphone dessiné et son animation (GSAP)
    dashboard/              éléments du tableau de bord
    admin/                  éléments de l'administration
    public/                 panier, fiche article, suivi de commande, pièces communes aux modèles
      table/                le panier de la table : ses pièces, et son lien avec le serveur
  templates/                les vingt modèles de page (un dossier chacun), leur registre, les établissements d'exemple
  i18n/                     les langues du site vitrine : textes français et anglais, adresses par langue
  lib/
    firebase/               connexion à Firebase (navigateur et serveur)
    db/                     SEUL endroit qui lit et écrit Firestore
    auth/                   session, droits, rôles, codes de vérification
    email/                  envoi des e-mails et gabarit HTML commun
    billing/                offres, état de l'abonnement, module de paiement
    orders/                 règles du cycle de commande et de l'addition, code des tables
    qr/                     dessin des QR et des planches
    images/                 réduction et conversion des photos
    public/                 ce que la page d'un établissement montre à ses clients
    validation/             schémas Zod
    utils/                  petits outils : classes CSS, écriture des prix
  config/
    plans.ts                offres, prix, limites
    reserved-slugs.ts       adresses réservées
    site.ts                 nom, domaine, contacts
scripts/
  emulators.mjs             lance Firebase en local
  set-super-admin.mjs       attribue la marque super-administrateur (npm run admin)
  demo.mjs                  crée l'établissement de démonstration en local (npm run demo)
firestore.rules
storage.rules
```

### Langues et thèmes
- **Deux langues pour le site vitrine** : le français à la racine, l'anglais sous `/en`. Tous les textes sont dans `src/i18n/dictionaries` ; un test vérifie que les deux langues ont exactement la même forme. Le tableau de bord et l'administration restent en français pour l'instant.
- **Mode clair et mode sombre** : la page est claire par défaut ; le bouton de l'en-tête pose `data-theme="dark"` sur la page et le navigateur retient le choix. Toutes les couleurs passent par les jetons de `globals.css`, donc chaque composant suit sans rien faire.

Trois règles de rangement :
1. **Seul `lib/db` parle à Firestore.** Aucune page, aucun composant.
2. **Les règles métier vivent dans `lib`**, pas dans les pages : état de l'abonnement, droits, transitions de commande, calcul des totaux.
3. **Les composants d'un espace ne sont pas importés dans un autre**, sauf ceux de `components/ui`.

---

## 15. Environnements et qualité

| Environnement | Base de données | Usage |
|---|---|---|
| **Local** | Émulateur Firebase, sur l'ordinateur | Développement, sans coût et sans risque |
| **Production** | Projet Firebase réel | Les vrais établissements |

En local, le projet s'appelle `demo-yeboue-tech` : un identifiant qui commence par `demo-` n'existe pas chez Google et ne peut tourner que sur les émulateurs. Dans l'autre sens, l'application **refuse de démarrer** si on lui demande d'utiliser les émulateurs avec un vrai projet, car ils acceptent n'importe quel jeton de connexion.

- **Tests automatiques** sur les règles qui touchent à l'argent et aux droits : état de l'abonnement, droits par rôle, transitions de commande, calcul des totaux, règles de sécurité Firestore.
- Deux commandes : `npm test` pour les tests rapides, `npm run test:emulators` pour ceux qui ont besoin de Firebase (elle démarre des émulateurs vides, teste, puis les referme).
- **Tests de parcours** sur trois chemins : inscription jusqu'à la mise en ligne, commande d'un client jusqu'à « servie », enregistrement d'un paiement.
- Accessibilité : navigation au clavier, contrastes suffisants, respect du réglage « réduire les animations ».

---

## 16. Ordre de construction

| Étape | Ce qui est construit | Sections concernées | État au 7 octobre 2026 |
|---|---|---|---|
| **0** | Projet, Firebase et émulateur, charte, polices, logo, composants de base | 14, 15 | Fait |
| **2a** | Page d'accueil du site vitrine : photos, vidéo, animation du téléphone, tarifs, questions | 4 | Fait, avec la galerie des modèles |
| **1a** | Comptes : inscription, vérification par code, e-mail HTML provisoire, connexion, session, profil | 3 | Fait. Reste : brancher le service d'e-mail, poser la maquette définitive de l'e-mail |
| **1b** | Création guidée d'un établissement, identifiant d'adresse | 5, 6.1 | Fait |
| **1c** | Éditeur de menu, photos | 6.2, 6.3 | Fait |
| **1d** | Page d'établissement, dix modèles, cache | 10, 11 | Fait |
| **1e** | QR général à télécharger | 6.4 | Fait (PNG et SVG) |
| **2b** | Reste du site vitrine : pages Tarifs, Fonctionnement, Contact, pages légales, établissement de démonstration | 4 | **À faire.** L'accueil réunit déjà tarifs, fonctionnement et questions ; l'établissement de démonstration existe en local (`npm run demo`). Les pages légales attendent le statut de l'entreprise |
| **3** | Administration, abonnements, paiements manuels, fin d'essai | 6.9, 6.10, 7, 8 | Fait |
| **4** | Tables, QR par table, panier, commande, écran de commandes, WhatsApp | 6.4 à 6.7, 9 | Fait |
| **5** | Équipe et rôles, avis, fidélité, statistiques | 2, 6.8 | Fait, **sauf la carte de fidélité** |
| **6** | Hôtel, modèles supplémentaires, GeniusPay, supports imprimés | 13 | Hôtels et résidences : fait (lignes sans prix, modèle Palace). Planche de QR Codes : faite. **À faire :** GeniusPay, affiche A5 |

Ce qui reste hors du code, et qui bloque la mise en ligne : le nom de domaine, le vrai projet Firebase, le service d'e-mail, le statut de l'entreprise.

Chaque étape se termine par une version qui fonctionne et que tu peux essayer.

La page d'accueil (2a) passe avant les comptes, à ta demande du 5 octobre 2026 : on fixe d'abord à quoi le site ressemble. Tant que l'inscription n'existe pas, ses boutons « Créer mon menu » ouvrent WhatsApp.

---

## 17. Ajustements du 6 octobre 2026

Décidés pendant la construction du produit complet. Là où ils contredisent une section plus haut, ce sont eux qui font foi.

| Sujet | Ce qui est construit |
|---|---|
| **Vingt modèles, couleurs libres et polices** (demandé le 29 novembre 2026) | La feuille de route passe de 80 à **20 modèles** : les 17 existants, plus Crépuscule (45), Clef (61) et Marbre (22). Les dix premiers gardent leur nom et leur idée, mais leur dessin, leur animation GSAP et leurs couleurs sont refaits (REPONSES.md, section L). Ordre : les couleurs libres et Braise ; les neuf autres anciens ; les sept récents branchés sur la palette ; les trois nouveaux. |
| **En-têtes de sécurité** (acceptés le 29 novembre 2026) | Le site refuse d'être affiché dans le cadre d'un autre site (`frame-ancestors 'self'`), pour qu'une page piège ne puisse pas faire cliquer un gérant à son insu. L'aperçu de l'écran Apparence, sur le même site, continue de marcher. |
| **Modèles de page** | Vingt modèles au lieu de trois, chacun avec sa mise en page, sa typographie et ses animations. Les couleurs, les dégradés et les polices choisis par le gérant s'appliquent à n'importe lequel. Chaque modèle se voit sans compte à l'adresse `/apercu/{modèle}`. |
| **Essai gratuit** | Il ne démarre plus à l'inscription mais à la fin de la création de l'établissement : le gérant choisit son offre et confirme son numéro WhatsApp, sans rien payer. **Décidé le 29 novembre 2026 : pendant l'essai, tout est ouvert**, quelle que soit l'offre choisie ; elle dit seulement ce qu'il gardera ensuite, et il peut en changer pendant les 14 jours. |
| **Fin d'essai** | L'administration liste les essais qui se terminent, avec un lien WhatsApp vers le gérant. |
| **Connexion** | E-mail et mot de passe : la connexion se fait côté serveur, le navigateur ne charge pas Firebase Auth. **Google** (ajouté le 28 novembre 2026), en bas de `/connexion` et `/inscription` : sur ces deux pages seulement, le navigateur charge Firebase Auth après l'affichage, ouvre la fenêtre de Google, puis remet le jeton au serveur. Le serveur vérifie que le jeton vient de Google, d'une connexion de moins de 5 minutes et d'une adresse vérifiée, crée la fiche du compte s'il n'en a pas, puis ouvre la session. Un compte créé par Google n'a pas de téléphone : le numéro WhatsApp est demandé à la création de l'établissement. L'adresse du site doit figurer dans les « domaines autorisés » de Firebase Authentication. |
| **Hébergement** | Vercel déploie la branche `master`. Le serveur tourne à Paris (`cdg1`, dans `vercel.json`), près de la base Firestore installée en `europe-west1` (Belgique) : chaque lecture fait l'aller-retour en quelques millisecondes au lieu de traverser l'Atlantique. Le compte de service Firebase a besoin du rôle « Utilisateur Cloud Datastore » dans Google Cloud (IAM) : sur un projet récent, il ne l'a pas d'office. |
| **Connexion et inscription : la bascule** (demandée le 28 novembre 2026, d'après le composant « AuthSwitch » de 21st.dev choisi par le fondateur) | Les deux pages partagent une même scène (`src/app/(acces)/layout.tsx`, `src/components/auth/auth-switch.tsx`), et gardent chacune leur adresse. Sur grand écran, un très grand cercle couleur encre couvre une moitié de l'écran : il porte le logo et l'invitation à passer à l'autre formulaire (« Nouveau ici ? », « Déjà un compte ? »). Au clic, il balaie l'écran jusqu'à l'autre moitié ; sous lui, les formulaires changent de côté, ses grands symboles font un quart de tour, puis les champs du nouveau formulaire montent en cascade. Sur téléphone, le cercle devient un bandeau en haut, dont la courbe passe d'un côté à l'autre. La bascule est faite en CSS, l'arrivée sur la page et les cascades avec GSAP. Le composant d'origine n'est pas copié tel quel : ses styles sont globaux (ils déformeraient les autres formulaires), et il a des couleurs, des textes et des boutons de réseaux sociaux qui ne sont pas les nôtres. |
| **Entrée des autres pages de compte** (demandée le 28 novembre 2026) | Vérification, mot de passe oublié et invitation entrent en scène avec GSAP (`src/components/auth/auth-motion.tsx`), sur téléphone comme sur ordinateur. À l'arrivée, le symbole du logo roule depuis la gauche jusqu'à sa place, le nom se déroule derrière lui, puis l'assiette se pose. Sur grand écran, le panneau de droite s'ouvre comme un rideau, ses grands symboles font un quart de tour (le repère qu'on aligne, comme dans l'e-mail), puis ils respirent doucement. Le contenu de la page arrive en cascade : le titre ligne par ligne, puis chaque champ. En passant d'une page de compte à l'autre, seul le contenu rejoue sa cascade (`src/app/(auth)/template.tsx`). Au premier chargement, un petit script fait attendre GSAP à ce qui va s'animer ; si JavaScript tarde plus d'une seconde, tout apparaît d'office en fondu et GSAP ne rejoue rien. Rien ne bouge si la personne a demandé moins d'animations. |
| **Mot de passe oublié** | Même principe que la vérification : un code à 6 chiffres par e-mail. |
| **Photos** | Le navigateur réduit la photo, puis l'envoie au serveur, qui vérifie les droits et la range dans Storage. Le navigateur n'écrit donc jamais dans Storage ; les photos sont lisibles par tous. |
| **Planches de QR Codes** | Une page prête à imprimer (ou à enregistrer en PDF depuis le navigateur) au lieu d'un fichier PDF fabriqué par le serveur. |
| **Lignes sans prix** | Un article peut ne pas avoir de prix et porter une mention (« Gratuit », « Inclus ») : c'est ce qui sert aux hôtels et aux résidences. |
| **Boutons « Créer mon menu »** | Ils mènent à `/inscription`. |
| **Lecture des photos** | Les photos ne sont pas lues directement dans Storage : le serveur les sert à l'adresse `/api/photo/…`. Les règles Storage restent donc entièrement fermées. |
| **Le panier de la table** (verdict demandé et accepté par le fondateur le 30 novembre 2026, REPONSES.md M.8) | Un panier, un envoi, une carte et un total par table. Sections 5 (`tabs`), 6.5, 6.6 et 9. Un cookie au hasard (`appareil`) reconnaît le téléphone ; l'addition n'en garde que l'empreinte. Il n'est « Secure » que si la page est en HTTPS : en essai sur le Wi-Fi (http://192.168…), le téléphone le refuserait. |
| **Suivi de commande** | Le client et le personnel écoutent Firestore en direct ; c'est la seule lecture que les règles ouvrent au navigateur. Le personnel y accède avec un jeton remis par le serveur, gardé en mémoire le temps de l'onglet. |
| **Administration** | Le super-administrateur peut ouvrir le tableau de bord de n'importe quel établissement, avec les droits du propriétaire ; chaque ouverture est inscrite au journal. Il peut aussi offrir des jours d'essai. |
| **Fidélité** | La carte de fidélité par numéro de téléphone n'est pas construite. Le site vitrine ne l'annonce donc plus : la ligne de l'offre « Menu + Commande » dit « Avis des clients après leur commande ». Le tableau de la section 7 la garde comme objectif. |
| **Vérification de l'e-mail** | Elle se fait en deux temps : le serveur vérifie le code, la page joue son animation, puis une seconde action ouvre la session vérifiée et envoie la personne là où elle allait (son invitation, ou le tableau de bord). |

## Lexique

| Dans le code | En français |
|---|---|
| `user` | Compte personnel |
| `establishment` | Établissement |
| `member` | Membre de l'équipe |
| `owner`, `manager`, `waiter`, `kitchen` | Propriétaire, gérant, serveur, cuisine |
| `item` | Article (plat, boisson, service) |
| `table` | Emplacement (table ou chambre) |
| `order` | Commande |
| `tab` | Addition d'une table |
| `draft` | Panier de la table, pas encore envoyé |
| `guest` | Une personne à table |
| `slug` | Identifiant de l'établissement dans l'adresse (`chez-ali`) |
| `template` | Modèle de page |
| `plan` | Offre |
| `trial` | Essai gratuit |
