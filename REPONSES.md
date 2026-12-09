# Yéboué Tech — questions et réponses

Toutes les réponses aux questions posées pendant le cadrage, pour s'y retrouver.
Le document de référence du projet reste [PROJET-SAAS.md](PROJET-SAAS.md).

---

## A. Le fonctionnement général

### Le SaaS gère tout, ou il sert seulement à faire des devis ?
Il gère tout. Le gérant s'inscrit, saisit ses informations, choisit son modèle, publie, reçoit ses commandes et paie, sans que tu interviennes. Tu ne fabriques pas un site par client.

### Où sont hébergées les pages des restaurants ?
Nulle part séparément. Il existe **une seule application**, hébergée à un seul endroit, et **une base de données** qui contient tous les restaurants.

La page d'un restaurant n'est pas un fichier : elle est fabriquée au moment où quelqu'un la demande, à partir des informations de la base. C'est exactement ce que fait Facebook avec les pages.

### Comment le QR Code sait-il qu'il appartient à M. Ali ?
Parce que c'est écrit dedans.

1. M. Ali nomme son établissement « Chez Ali ». La plateforme lui réserve l'identifiant `chez-ali`, que personne d'autre ne peut prendre.
2. Son QR Code est le dessin de l'adresse `ton-domaine/chez-ali`.
3. Un client scanne : son téléphone ouvre cette adresse.
4. L'application lit `chez-ali`, cherche ce restaurant dans la base, et renvoie sa page avec son menu, son modèle et sa couleur.

Pour un autre restaurant, l'adresse est différente, donc le QR est différent, donc la page est différente.

### Faut-il payer une IA pour créer les pages ?
Non. Les modèles sont programmés une fois pour toutes. Le choix du gérant est enregistré comme deux simples valeurs, par exemple `modèle : braise` et `couleur : orange`. Quand la page s'affiche, elle applique ces valeurs. Cela ne coûte rien.

### L'hébergement est-il compris dans l'abonnement du gérant ?
Oui. Tu paies un seul hébergement pour toute la plateforme. Un restaurant de plus ne te coûte presque rien : quelques lignes dans la base et ses photos.

### Qui modifie le menu après la mise en ligne ?
Le gérant lui-même, depuis son tableau de bord : ajouter un plat, changer une photo, modifier un prix. Le changement est visible immédiatement.

---

## B. Les QR Codes

### Statique ou permanent ?
C'est la même chose. L'image du QR ne change jamais, l'adresse qu'il contient non plus. Seul le contenu de la page change quand le gérant modifie son menu.

### Faut-il payer une autre plateforme pour générer les QR Codes ?
Non. Dessiner un QR Code est un simple calcul, fait par une bibliothèque de code libre et gratuite installée dans notre application. Pas de limite, pas de coût.

### La plateforme peut-elle vraiment générer 70 QR Codes pour un seul restaurant ?
Oui, en moins d'une seconde. Le gérant indique « Étage : 60 tables » et « Rez-de-chaussée : 10 tables ». La plateforme crée 70 adresses (`…/chez-ali/t/1` à `…/t/70`) et fournit un seul PDF à imprimer, chaque QR portant son étiquette. Avec 700 tables, ce serait pareil.

### Que se passe-t-il pour les QR à la fin de l'essai gratuit ?
Rien. Les QR posés pendant l'essai restent valables une fois l'abonnement payé.

### Pourquoi le nom de domaine est-il urgent ?
L'adresse imprimée dans chaque QR contient ton nom de domaine. Il faut donc l'acheter **avant** d'imprimer le premier vrai QR, et ne jamais le perdre : sinon tous les QR déjà posés ne mènent plus nulle part.

---

## C. L'essai gratuit et les offres

### Que contient l'essai de 14 jours ?
Tout : le menu et la commande. Le gérant ajoute lui-même ses photos, pose ses QR, et teste en conditions réelles. (Confirmé le 29 novembre 2026 : pendant l'essai, tout est ouvert, quelle que soit l'offre choisie.) À la fin, il choisit l'offre « Menu » ou « Menu + Commande ».

### Et le photographe ?
C'est une option à part, que le gérant peut commander à tout moment, pendant ou après l'essai.

### Quels prix ?
**Décision : Menu à 10 000 F par mois, Menu + Commande à 25 000 F par mois.**

Les concurrents relevés :

| Service | Pays | Prix par mois |
|---|---|---|
| MenuPro | Côte d'Ivoire | 5 000 / 15 000 / 25 000 / 85 000 F, avec nombre de plats limité |
| Scanifood | Sénégal | 14 900 F, commande incluse |
| SamaMenu Pro | Sénégal | À partir de 10 000 F |
| Menu Digital SN | Sénégal | À partir de 10 000 F |
| Services internationaux | — | Environ 8 500 à 18 000 F |

### Que veut dire « 10 accès pour votre équipe » ?
Un accès, c'est un compte pour une personne de l'équipe du restaurant. Au lieu de partager un seul mot de passe, chacun se connecte avec le sien et ne voit que ce qui le concerne :
- le **serveur** voit et traite les commandes ;
- la **cuisine** voit les plats à préparer ;
- le **gérant** modifie le menu, les prix, les photos ;
- le **propriétaire** est le seul à gérer l'abonnement et à inviter ou retirer quelqu'un.

L'offre Menu donne 2 accès (le propriétaire et une autre personne), l'offre Menu + Commande en donne 10. Quand un employé s'en va, le propriétaire retire son accès d'un geste, sans changer de mot de passe pour tout le monde. Le détail des droits est dans ARCHITECTURE.md, section 2.

### Comment se situent ces prix ?
Le Menu est au prix d'entrée des concurrents. L'offre complète est au niveau de l'offre « Pro » du concurrent ivoirien, mais sans limite de plats ni de commandes : c'est l'argument à mettre en avant.

---

## D. Les commandes

### Comment la commande arrive-t-elle en cuisine ?
Un téléphone ou une tablette reste ouvert au comptoir sur la page « Commandes ». Dès qu'un client valide son panier, la commande s'y affiche en une ou deux secondes avec une sonnerie. Le personnel touche « Acceptée », « Prête », « Servie », et le client suit ces étapes sur son téléphone.

### Pourquoi WhatsApp, puisqu'on a une interface ?
WhatsApp ne remplace pas l'interface : le client choisit toujours ses plats sur la page du restaurant. WhatsApp sert seulement à **acheminer la commande jusqu'au gérant**, dans deux cas :
- la commande à emporter ou en livraison, où il faut discuter de l'adresse et de l'heure ;
- le petit établissement qui n'a personne pour surveiller un écran.

---

## E. Les photos

### Le gérant envoie ses photos, ou j'envoie un photographe ?
Les deux. Par défaut, le gérant ajoute ses propres photos, sans frais, pour ne jamais bloquer son inscription. En option payante, le pack photo avec ton photographe partenaire : c'est la formule la plus professionnelle, et tu gardes une marge.

### Et pour le site, sans client ?
Des images de banques libres (Unsplash, Pexels) pour l'établissement de démonstration, présenté comme une démonstration. Les plats ivoiriens y sont rares : une séance photo sera peut-être nécessaire.

---

## F. La technique

### Firebase ou PostgreSQL ?
**Firebase.** J'avais recommandé PostgreSQL ; je change d'avis parce que tu maîtrises Firebase et que tu développes seul. Bien connaître son outil compte plus que choisir l'outil théoriquement parfait.

Firebase convient bien au menu (rangé en dossiers) et à l'écran de commandes en direct. Ses deux défauts sont neutralisés dès le départ :
- **le coût à la lecture** : la page du restaurant est mise en cache, donc mille scans ne coûtent qu'une lecture ;
- **les statistiques** : un petit compteur par restaurant et par jour.

### GSAP ou Motion ?
Les deux, chacun à sa place : GSAP pour les grandes animations du site vitrine (dont le téléphone), Motion pour les petites transitions de l'application. GSAP est gratuit, extensions comprises.

### GeniusPay ?
Bon candidat : pas d'abonnement, 1 % + 100 F par paiement plus les frais de l'opérateur. Avec Wave, cela fait 350 F sur un abonnement de 10 000 F.

Deux choses à leur demander avant de compter dessus :
- leur page d'inscription affiche une liste d'attente : quand le compte sera-t-il réellement ouvert ?
- ils se présentent comme un service d'intégration technique, pas comme un établissement de paiement : faut-il en plus un compte marchand chez Wave ou Orange ?

En attendant, les gérants te paient par Wave ou Orange Money et tu actives leur abonnement à la main.

---

## G. L'identité

### Quel logo ?
« Le repère » : le carré arrondi avec un point au centre que l'on voit aux coins de tout QR Code, et qui ressemble aussi à une assiette vue de dessus. Mieux vaut ne pas le générer avec un outil d'images : je le dessine en SVG, net à toutes les tailles.

### Quelles polices ?
Bricolage Grotesque pour les titres, Hanken Grotesk pour le texte. Gratuites toutes les deux.

### À quoi sert la page « charte » ? Est-ce que le site ressemblera à ça ?
Non. C'est la boîte à outils du site : les couleurs, les polices, les boutons et les champs avec lesquels toutes les pages sont construites. Elle sert à vérifier que tout est cohérent, et elle n'apparaît pas sur le site en ligne. Le site lui-même, c'est la page d'accueil et les suivantes, avec de vraies photos.

### Des cartes avec des icônes, ou avec des images ?
Avec des images. Une carte faite d'une icône et de trois lignes de texte se voit sur tous les sites générés automatiquement. Les cartes du site montrent donc de vraies photos (plats, salles, tables), et les fonctions sont présentées avec une photo et un morceau de l'interface réelle. Les photos viennent de banques d'images libres de droits ; leurs sources sont notées dans le projet.

### Le téléphone animé ?
Il reste une animation du site vitrine, sans rien de cliquable. On améliore son cadre, on remplace les rectangles gris par un vrai menu, et l'animation se joue au fil du défilement. Il n'apparaît ni dans l'inscription ni dans le tableau de bord.

---

## H. Le produit, tel qu'il est construit

Tout ce qui suit existe dans le dossier `plateforme/` et se lance sur votre ordinateur. Rien n'est encore en ligne.

### Comment l'essayer

Deux commandes, dans deux fenêtres de terminal ouvertes dans le dossier `plateforme` :

1. `npm run emulators` — attendez la phrase « All emulators ready ». Si votre ordinateur est trop occupé, la commande réessaie toute seule.
2. `npm run local` — la première fois, le site se construit : comptez une dizaine de minutes. Ensuite il est sur http://localhost:3000, et **chaque page s'ouvre aussitôt**. Les fois suivantes : `npm run local -- --lancer`, sans attente.

Le restaurant d'exemple et ses deux comptes sont déjà enregistrés. (Si un jour ils manquent : `npm run demo` les recrée.)

| Pour voir… | Adresse | Compte |
|---|---|---|
| Le site vitrine | http://localhost:3000 | — |
| Un modèle de page | http://localhost:3000/apercu/braise | — |
| Le restaurant d'exemple, côté client | http://localhost:3000/le-palmier | — |
| Le même, depuis une table (avec la commande) | Dans **Tables et QR Codes**, touchez un numéro : l'adresse contient le code secret de la table | — |
| Le tableau de bord du gérant | http://localhost:3000/connexion | `gerant@demo.test` / `demo-1234` |
| L'administration (vous) | http://localhost:3000/admin | `admin@demo.test` / `demo-1234` |

Pour passer d'un compte à l'autre, déconnectez-vous d'abord (ou ouvrez une fenêtre de navigation privée).

**Pourquoi `npm run local` et pas `npm run dev` ?** Avec `npm run dev`, le site prépare chaque page au moment où vous l'ouvrez : sur votre ordinateur, c'est une à deux minutes d'attente par page. C'est le mode pour modifier le code. Pour regarder et faire essayer, `npm run local` est bien plus agréable. Une fois le site en ligne, ce délai n'existe pas du tout.

### Le parcours d'un gérant

1. Il touche « Créer mon menu » sur le site : il arrive sur l'inscription, plus sur WhatsApp.
2. Il saisit son nom, son numéro, son e-mail, un mot de passe.
3. Il reçoit un code à six chiffres et le tape dans les six cases animées. En local, aucun e-mail ne part : le code est affiché sur la page.
4. Quatre écrans : **son établissement** (nom, type, quartier, WhatsApp), **l'apparence** (un des vingt modèles, ses couleurs, ses polices, son logo, sa photo), **sa carte** (il peut partir d'une carte d'exemple), **son offre**.
5. Sur le dernier écran, il choisit son offre et confirme son numéro WhatsApp. **Il ne paie rien** : l'essai de 14 jours démarre, sa page est en ligne, son QR Code est prêt.

### Les vingt modèles

| Modèle | Son idée |
|---|---|
| **Braise** | Le gril : la grille se lève sur la photo, le prix est planté sur un drapeau |
| **Ardoise** | Le tableau noir du maquis : la craie écrit, l'éponge passe |
| **Table d'hôte** | La carte reliée, qui s'ouvre comme un livret |
| **Comptoir** | Le bar la nuit : les verres glissent, le prix est un sous-verre |
| **Palace** | Les portes du palace s'ouvrent, l'aiguille de l'ascenseur montre l'étage |
| **Magazine** | Une revue qu'on feuillette, avec sa couverture et son code-barres |
| **Épure** | Le plan d'architecte : le prix est une cote |
| **Marché** | Des légumes dessinés tombent dans la caisse du marché |
| **Carnet** | Le ticket de caisse, qui sort de l'imprimante ligne après ligne |
| **Vitrine** | La devanture : le rideau se lève, un store s'ouvre devant chaque plat |
| **Gbaka** | La carrosserie peinte du minibus |
| **Enseigne** | L'enseigne peinte à la main, les prix en étoile |
| **Pagne** | Le wax, des cartes cousues |
| **Garba** | De grandes assiettes rondes sur la toile cirée |
| **Guirlande** | Le marché de nuit, sous sa guirlande d'ampoules |
| **Écolier** | Le cahier d'écolier, les prix entourés en rouge |
| **Stade** | Le jour de match : tableau à volets, numéros de maillot |
| **Marbre** | La table de marbre, des dalles serties de laiton (restaurants chics) |
| **Crépuscule** | Le soir sur la lagune, une fenêtre par boisson (bars, lounges) |
| **Clef** | On entre par le trou de la serrure, un porte-clefs par service (hôtels, résidences) |

Chaque modèle a sa mise en page, ses polices et ses animations. Toutes leurs couleurs se changent (fond, cartes, texte, bandeau, boutons) : le texte reste lisible, c'est calculé. Sur la page d'aperçu, les pastilles du bandeau changent la couleur, et les flèches passent d'un modèle à l'autre.

### Ce que le gérant peut faire ensuite

- **Carte** : catégories, articles, prix, photos, ordre, rupture d'un geste. Chaque changement est en ligne tout de suite.
- **Tables et QR Codes** : il crée ses zones (« Terrasse », 12 tables) ; un QR Code par table, et une planche à imprimer avec tous les codes.
- **Commandes** : elles arrivent en direct, avec une sonnerie. Accepter, prête, servie. Le client voit l'état changer sur son téléphone.
- **Apparence**, **Informations** (adresse, horaires, carte en anglais), **Statistiques** (scans, ventes, avis), **Équipe** (inviter un serveur par un lien), **Abonnement**.

### Ce que vous faites, vous, dans l'administration

- Voir les inscrits, les essais en cours, ce que vous avez encaissé.
- **À relancer** : la liste des essais qui se terminent dans les cinq jours. Un bouton ouvre WhatsApp sur le numéro du gérant, le message déjà écrit.
- Enregistrer un paiement reçu par Wave ou Orange Money : l'abonnement est prolongé aussitôt.
- Offrir sept jours d'essai de plus, suspendre un établissement, ou ouvrir le tableau de bord d'un gérant pour l'aider.

### Ce qui n'est pas fait

| Quoi | Pourquoi |
|---|---|
| La carte de fidélité | Pas construite. Je l'ai donc retirée de la liste de l'offre à 25 000 F sur le site (il est écrit « Avis des clients après leur commande ») : le site ne promet que ce qui existe. Dites-moi si vous voulez que je la construise. |
| Les pages Tarifs, Fonctionnement et Contact séparées | La page d'accueil réunit déjà ces trois parties. |
| Les pages légales (mentions, conditions de vente) | Elles demandent le nom et le statut de votre entreprise. |
| Le paiement en ligne (GeniusPay) | Il demande un compte marchand. En attendant, le paiement est enregistré à la main. |
| La connexion avec Google | Remise à plus tard : e-mail et mot de passe suffisent pour commencer. |
| L'e-mail définitif | Le gabarit actuel est provisoire, en attendant votre maquette. |

### Ce qu'il me faut de vous pour mettre en ligne

1. **Un nom de domaine.** C'est le plus urgent : son adresse est dessinée dans chaque QR Code. On ne peut imprimer aucun QR Code avant.
2. **L'accès à votre service d'e-mail**, pour que les codes de vérification partent vraiment.
3. **Un projet Firebase** à votre nom (gratuit pour démarrer).
4. **La maquette de l'e-mail**, quand vous l'aurez dessinée.
5. **Vos propres photos** : celles du site viennent de banques d'images.
6. **Une relecture de l'anglais** du site par quelqu'un dont c'est la langue.

---

## I. Ce que disent les trois débats, et ce qu'on en fait (21 novembre 2026)

Fichiers lus : [Transcription debat yeboue tech.md](Transcription%20debat%20yeboue%20tech.md), [debat-architecture-next.md](debat-architecture-next.md) et [ttp.md](ttp.md). Chaque critique a été vérifiée dans le code avant d'être retenue ou écartée.

### I.1 Firebase ou PostgreSQL ?

**Verdict : on garde Firebase.**

- **Tout est construit et testé sur Firestore** : comptes, menus, 20 modèles, commandes en direct, administration. Passer à PostgreSQL voudrait dire réécrire l'accès aux données, les règles de sécurité, le temps réel et les tests, soit plusieurs semaines sans gagner un seul client.
- **Vous maîtrisez Firebase**, vous ne voulez pas de Supabase, et PostgreSQL demande un service de plus à administrer, ainsi qu'un temps réel des commandes à reconstruire.
- **Le coût reste faible à votre échelle.** Firestore offre un quota gratuit chaque jour (de l'ordre de 50 000 lectures et 20 000 écritures, à vérifier au lancement). La page d'un établissement est gardée en cache : elle ne relit la base qu'après une modification du menu.

Plusieurs critiques des débats reposent sur des erreurs :

| Ce que dit le débat | Ce qui est vrai dans le code |
|---|---|
| « La donnée brute est perdue dans les compteurs du jour » | Faux. Chaque commande est gardée en entier : lignes, prix copiés, heures. Les compteurs ne sont qu'un résumé ; tout peut être recalculé plus tard. |
| « Une rupture de stock vide le cache de toute la plateforme » | Faux. Chaque établissement a son propre cache. Une rupture chez Ali ne vide que la page d'Ali. Le pire cas, des dizaines de clients qui scannent dans la même seconde, coûte quelques milliers de lectures, soit moins d'un centime. |
| « Un filtre oublié et un maquis voit les chiffres de tous les autres » | Les données de chaque établissement sont rangées dans son propre dossier de la base. Pour lire des commandes, il faut nommer l'établissement : on ne peut pas « oublier le filtre » comme dans une grande table commune. Le navigateur, lui, ne peut lire que les commandes, et les règles de Firestore le vérifient. Avec PostgreSQL aussi, un serveur connecté en administrateur passe outre la protection par ligne : le risque est le même. |

**Ce qui me ferait changer d'avis :** le jour où des gérants demanderont des analyses lourdes (ventes croisées sur plusieurs mois, stock, comptabilité). Il suffira alors de **copier** les commandes vers un outil d'analyse (BigQuery, par l'extension officielle de Firebase, ou une base PostgreSQL réservée à la lecture), sans toucher au reste. La règle « seul `lib/db` parle à Firestore » rend ce changement possible.

### I.2 Les critiques justes, et la réponse

| Critique | Ce qui est vrai | Ce qu'on fait |
|---|---|---|
| **Le nom de domaine n'est pas acheté** | C'est le point le plus grave des trois débats. Si quelqu'un d'autre achète l'adresse, tous les QR posés sur les tables mènent chez lui. | L'acheter maintenant (`yebouetech.com` et, si possible, `.ci`), avec renouvellement automatique et plusieurs années payées d'avance. Il débloque aussi l'envoi des e-mails. |
| **Le paiement arrive à la main sur votre numéro** | Vous devenez le goulot : si vous dormez, rien ne se débloque. Le menu n'est pas coupé au bout de 5 jours (après les 5 jours de grâce, il reste visible pendant 30 jours), mais la commande, elle, est désactivée. | **Tout de suite :** quand le gérant saisit sa référence Wave ou Orange Money, l'abonnement est prolongé de 48 heures automatiquement, et vous confirmez ensuite. **Ensuite :** paiement automatique avec notification. GeniusPay est en liste d'attente ; comparer aussi CinetPay, PayDunya et l'API de Wave pour les entreprises (frais, documents exigés, compte marchand, tout est à vérifier). Le code ne change qu'à un seul endroit. |
| **Le temps réel est fragile en 3G** | En partie vrai. Si la tablette de la cuisine perd le réseau, Firestore garde la dernière liste et se reconnecte en silence : l'écran ne dit pas qu'il n'est plus à jour. | On garde Firestore, et on ajoute un bandeau rouge « Connexion perdue » (Firestore indique quand ses données viennent de la mémoire du téléphone), plus une vérification par le serveur toutes les minutes, en secours. |
| **Une commande qui n'arrive pas** | Si l'envoi d'une commande à table échoue, le client ne voit qu'un message d'erreur. | Proposer alors « Envoyer par WhatsApp », avec le panier déjà écrit. Le débat croyait que ce secours existait ; il n'existe que pour l'offre Menu. |
| **80 modèles à maintenir** | Le risque, c'est votre temps, pas le code : le panier, la fiche article et le suivi de commande sont déjà communs. | S'arrêter à 17 modèles pour le lancement. Toute nouvelle information à afficher partout (allergènes, par exemple) passe par une pièce commune que chaque modèle place. Avant d'en ajouter d'autres : une page d'essai qui montre chaque modèle avec un menu difficile (noms très longs, pas de photo, beaucoup d'étiquettes, lignes sans prix). |
| **Le site au style néon** | C'était l'ancien site. Il est rangé dans `ancien-site/` et l'application ne le sert plus. | Vérifier qu'aucune ancienne adresse (GitHub Pages par exemple) ne l'affiche encore. |
| **Tout dans une seule application** | Une mauvaise mise à jour peut casser tous les menus d'un coup. En revanche, sur Vercel, chaque page tourne à part : un bug dans l'administration ne fait pas tomber les menus. | On garde une seule application. On teste avant chaque mise en ligne, on sait revenir à la version précédente en un clic sur Vercel, et on reçoit une alerte si le site tombe (voir I.3). |
| **Les gérants ne possèdent pas leur adresse** | Leur lien dépend de votre domaine. | L'écrire dans les conditions de vente : l'adresse d'un établissement ne change jamais. Plus tard, en option payante : leur propre nom de domaine. |

### I.3 Les failles que les débats n'ont pas vues

| Faille | Ce qu'on fait |
|---|---|
| Le frein contre les abus (nombre d'envois par appareil) est compté dans la mémoire de chaque serveur. Sur Vercel, les serveurs apparaissent et disparaissent sans arrêt : ce frein ne retient presque rien. | Le remplacer par un compteur partagé (par exemple Upstash, gratuit pour démarrer, à vérifier) ou par les règles de limitation de Vercel. |
| Aucune sauvegarde de la base n'est prévue. | **Fait le 22 novembre** : sauvegarde chiffrée chaque nuit par GitHub, et alarme qui verrouille la base si des données disparaissent (section J). Plus tard, avec le forfait Blaze : les sauvegardes gérées de Firestore. |
| Personne n'est prévenu si le site tombe à 21 h un samedi. | Une surveillance gratuite (UptimeRobot ou Better Stack) qui ouvre `/api/health` et une page de démonstration toutes les 5 minutes et vous prévient, plus Sentry (offre gratuite) pour voir les erreurs. |
| La mise en ligne sur Vercel est encore en réglage (derniers commits : l'erreur de `firebase-admin`). | Vérifier qu'elle fonctionne de bout en bout. |
| L'offre gratuite de Vercel interdit l'usage commercial. | Passer à l'offre Pro (environ 20 $ par mois) à l'ouverture, ou héberger chez Firebase App Hosting. |

### I.4 Ce qu'on fait, dans l'ordre

1. **Acheter le nom de domaine.** *(vous)*
2. **Créer le vrai projet Firebase** : forfait à l'usage, alerte de budget, sauvegardes. *(vous, puis moi pour le réglage)*
3. **Mettre en ligne sur Vercel** avec le domaine, et réparer le déploiement. *(moi)*
4. **Brancher les e-mails** (Resend, qui demande le domaine). *(vous ouvrez le compte, je le branche)*
5. **La fiabilité** : bandeau « Connexion perdue », secours WhatsApp, activation provisoire de 48 h, frein partagé contre les abus, surveillance. *(moi)*
6. **Les pages légales**, dès que le statut de l'entreprise existe.
7. **5 à 10 établissements pilotes**, gratuits pendant 3 mois contre leurs retours.
8. **Le paiement automatique**, dès qu'un prestataire accepte votre compte.
9. **Seulement ensuite**, les modèles 18 et suivants, choisis selon ce que demandent les pilotes.

### I.5 Ce qu'on ne fait pas

- Pas de passage à PostgreSQL maintenant.
- Pas de découpage en plusieurs applications ou serveurs.
- Pas de nouveaux modèles avant les premiers clients.
- Pas de remplacement du temps réel par un simple rafraîchissement : le rafraîchissement ne sert que de secours.
- Pas un seul QR Code imprimé avant l'achat du domaine.

### I.6 Les outils

| Besoin | Outil | État | Coût |
|---|---|---|---|
| L'application | Next.js, React, TypeScript, Tailwind, GSAP, Motion | En place | Gratuit |
| Données, comptes, photos | Firebase (Firestore, Auth, Storage) | En place ; vrai projet à créer | Gratuit sous le quota ; carte bancaire exigée |
| Hébergement | Vercel | En réglage | Environ 20 $ par mois pour un usage commercial |
| Adresse | Nom de domaine | **À acheter** | Environ 10 à 20 $ par an pour un `.com` ; `.ci` à vérifier |
| E-mails | Resend | Code prêt | Offre gratuite pour démarrer (à vérifier) |
| Paiement automatique | GeniusPay, ou CinetPay, PayDunya, Wave | À choisir | Un pourcentage par paiement |
| Frein contre les abus | Compteur partagé (Upstash) ou Vercel | À ajouter | Gratuit pour démarrer |
| Sauvegardes | Chaque nuit par GitHub, chiffrées (section J) ; plus tard, sauvegardes gérées de Firestore | Code fait, secrets à régler | Gratuit |
| Alarme de la base | GitHub toutes les 5 minutes, alerte Telegram ou WhatsApp (section J) | Code fait, secrets à régler | Gratuit |
| Surveillance | UptimeRobot ou Better Stack, et Sentry | À ajouter | Gratuit |
| Analyses lourdes | BigQuery | Plus tard, si les gérants le demandent | — |

---

## J. La sécurité tirée des trois vidéos TikTok (22 novembre 2026)

### J.1 Ce que disent les vidéos

| Vidéo | Ce qu'elle dit | Comment je l'ai lue |
|---|---|---|
| **1.** @rilayc0de, 77 s : « Ton app vibecodée marche avec 1 utilisateur… mais avec 100 000 ? » | Quatre briques pour tenir la foule : un répartiteur de charge, un gestionnaire de connexions à la base, Redis (une mémoire rapide pour les données les plus demandées) et un CDN (des serveurs proches des visiteurs). | Paroles et images |
| **2.** @dev_dson, 62 s : « Ne laisse jamais ta base sans sauvegarde automatique » | Chaque nuit, une tâche GitHub copie la base et la chiffre. L'adresse de la base et le mot de passe vont dans les secrets de GitHub, jamais dans le code. Chaque copie est gardée 30 jours. L'étape que tout le monde oublie : savoir restaurer (télécharger, déchiffrer, recharger). « Une sauvegarde que tu ne sais pas restaurer ne sert à rien. » | Paroles et images |
| **3.** @dev_dson, 66 s : « Si quelqu'un vide ta base cette nuit, tu ne le sauras qu'au réveil » | Une alarme compte les lignes de la base toutes les 5 minutes. Si ça chute, elle fige la base (plus rien ne s'efface) et un messager envoie un message sur Telegram ou WhatsApp, plus un appel si l'application est très sensible. Ensuite on restaure. GitHub peut avoir quelques minutes de retard. | Sa description complète seulement : TikTok a bloqué le téléchargement de cette vidéo-là |

Les vidéos 2 et 3 parlent de Supabase et Neon (des bases PostgreSQL). Tout a été adapté à Firestore.

### J.2 La vidéo 1 : déjà couverte par Vercel et Firebase

| Brique de la vidéo | Chez Yéboué Tech |
|---|---|
| Répartiteur de charge | Vercel le fait tout seul : il ajoute des serveurs quand la foule arrive. |
| Gestionnaire de connexions | Inutile : Firestore ne fonctionne pas par connexions comme PostgreSQL, et Google absorbe la charge. C'est un argument de plus pour garder Firebase (I.1). |
| Redis | La page de chaque établissement est déjà gardée en mémoire : elle ne relit la base qu'après une modification du menu. |
| CDN | Vercel sert déjà les images, les styles et les scripts depuis des serveurs proches des visiteurs. |

Le seul manque est le frein partagé contre les abus (I.3), qui peut justement utiliser un Redis (Upstash). Il est prévu à l'étape « fiabilité ».

### J.3 La vidéo 2 : une sauvegarde chiffrée chaque nuit (fait)

- **Chaque nuit vers 2 h 17**, GitHub lance la sauvegarde. Elle lit tous les documents de la base et la liste des comptes, les compresse, puis les chiffre avec votre mot de passe des sauvegardes.
- **Elle relit tout de suite le fichier**, pour prouver qu'il s'ouvre, puis le range **30 jours** dans l'onglet Actions du dépôt GitHub.
- **Le dépôt est public.** Le fichier est donc chiffré : sans le mot de passe, personne ne peut le lire, et toute modification du fichier se voit. Le journal de la tâche n'affiche aucun chiffre.
- **Restaurer** se fait en une commande. On essaie d'abord sur les émulateurs, sans risque, puis sur le vrai projet (J.6).

**Ce qui n'est pas sauvegardé :**
- Les photos : elles sont dans Firebase Storage, à traiter avec le forfait Blaze.
- Les mots de passe des comptes : Firebase ne les donne pas. Après une restauration des comptes, chacun passe par « Mot de passe oublié ».
- Les codes envoyés par e-mail : ils ne vivent que 10 minutes.

**La limite.** Lire toute la base coûte une lecture par document, et l'offre gratuite en donne 50 000 par jour. Au-delà de 40 000 documents, la sauvegarde s'arrête et le dit, plutôt que de bloquer le site jusqu'au lendemain. Il faudra alors passer au forfait Blaze et activer :
- les **sauvegardes gérées de Firestore**, payées au volume gardé et non à la lecture ;
- la **récupération à un instant donné**, qui permet de revenir jusqu'à 7 jours en arrière, à la minute près. C'est l'équivalent du « Neon 6 heures » de la vidéo.

### J.4 La vidéo 3 : une alarme toutes les 5 minutes (fait)

1. GitHub appelle le site toutes les 5 minutes, à l'adresse `/api/surveillance`, avec un secret. Sans ce secret, l'adresse répond « introuvable ».
2. Le site compte les documents de 13 collections et compare au comptage d'avant :
   - **Ce que le site n'efface jamais** (établissements, comptes, commandes, avis, paiements, statistiques, adresses de pages, journal d'administration) : la moindre baisse déclenche l'alarme.
   - **Ce que les gérants effacent au quotidien** (plats, catégories, salles, tables, membres d'équipe) : l'alarme ne se déclenche que si plus de 50 documents disparaissent d'un coup, ou 30 % sur une grosse base.
3. Si ça chute, le site :
   - **verrouille la base d'abord** : plus rien ne s'écrit ni ne s'efface depuis le site. Les menus restent visibles. À table, le client lit : « Les commandes en ligne sont suspendues un instant. Appelez un serveur pour commander. » ;
   - **vous prévient ensuite** sur Telegram, et sur WhatsApp si vous l'avez réglé ;
   - **fait échouer la tâche GitHub**, qui vous envoie aussi un e-mail.
4. **En plus :** si le site ne répond plus, la tâche échoue aussi, et vous recevez l'e-mail. Cela couvre une partie de la surveillance prévue en I.3.

**L'appel téléphonique** n'est pas mis : la vidéo le réserve aux applications très sensibles, et un menu de restaurant ne l'est pas. Il s'ajoute facilement plus tard.

**Le coût** : environ 13 lectures par passage tant que la base est petite (une lecture par tranche de 1 000 documents), soit environ 3 700 lectures par jour sur les 50 000 gratuites.

**La limite.** Le verrou arrête tout ce qui passe par le site. Si quelqu'un volait la clé secrète de Firebase, il pourrait effacer sans passer par le site. L'alarme le verrait quand même, et vous préviendrait, mais le verrou ne l'arrêterait pas. Dans ce cas :
1. Supprimer la clé : console Google Cloud, « Comptes de service », « Clés ».
2. En créer une nouvelle, et la mettre dans Vercel et dans GitHub.
3. Restaurer (J.6).

Pour éviter ce cas, la règle de la vidéo est appliquée : les clés ne sont que dans les secrets de Vercel et de GitHub, jamais dans le code. J'ai vérifié tout l'historique du dépôt : aucune clé n'y a jamais été publiée.

### J.5 Ce que vous devez régler, une fois le vrai projet Firebase créé

1. **Deux secrets.** Dans le terminal de VS Code, tapez `npm run secret` deux fois. Le premier résultat sera `SURVEILLANCE_SECRET`, le second `BACKUP_PASSPHRASE`.
   - Gardez `BACKUP_PASSPHRASE` aussi **hors de l'ordinateur** (sur papier, bien rangé) : sans lui, aucune sauvegarde ne s'ouvre.
   - Ne m'envoyez jamais ces secrets dans la conversation.
2. **Le robot Telegram.**
   1. Dans Telegram, écrivez à **@BotFather**, envoyez `/newbot` et choisissez un nom. Il vous donne un jeton : c'est `TELEGRAM_BOT_TOKEN`.
   2. Écrivez « bonjour » à votre nouveau robot.
   3. Ouvrez dans le navigateur `https://api.telegram.org/bot<JETON>/getUpdates`, en remplaçant `<JETON>` par votre jeton. Le nombre qui suit `"chat":{"id":` est `TELEGRAM_CHAT_ID`.
   4. **WhatsApp, si vous le voulez en plus :** suivez la page WhatsApp de callmebot.com. Vous envoyez un message d'activation depuis votre WhatsApp, et vous recevez une clé.
3. **Vercel**, dans Settings puis Environment Variables : ajoutez `SURVEILLANCE_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` et, si vous avez choisi WhatsApp, `CALLMEBOT_WHATSAPP_PHONE` et `CALLMEBOT_WHATSAPP_APIKEY`. Puis faites « Redeploy ».
4. **GitHub**, dans le dépôt : Settings, « Secrets and variables », Actions, puis « New repository secret ». Créez :
   - `FIREBASE_SERVICE_ACCOUNT` : ouvrez le fichier `.json` de la clé avec le Bloc-notes, copiez **tout**, et collez ;
   - `BACKUP_PASSPHRASE` ;
   - `SURVEILLANCE_SECRET`, le même que dans Vercel.
5. **Essayer.** Dans l'onglet Actions de GitHub, ouvrez « Sauvegarde de la base » et cliquez « Run workflow ». Faites de même avec « Alarme de la base ». Les deux doivent passer au vert.
6. **Protéger la base contre la suppression.** Je l'active après votre `firebase login`, en une commande : elle empêche d'effacer toute la base d'un clic.
7. **Une fois par mois, 5 minutes**, pour être sûr que les sauvegardes servent vraiment :
   1. Dans l'onglet Actions, ouvrez la dernière « Sauvegarde de la base », téléchargez le fichier sous « Artifacts » et dézippez-le.
   2. Rechargez-le dans les émulateurs : `npm run restauration -- chemin\du\fichier.ytsv`.
   Une sauvegarde jamais essayée ne vaut rien : c'est l'étape oubliée de la vidéo 2.

**À savoir.** GitHub met en pause les tâches programmées d'un dépôt public après 60 jours sans aucun changement dans le dépôt. Il prévient par e-mail avant ; il suffit alors de cliquer « Enable workflow ».

### J.6 Si l'alarme sonne

1. **Pas de panique** : les menus restent en ligne.
2. **Voir ce qui a disparu** : `npm run verrou -- --prod` affiche la raison, et les chiffres juste avant la chute.
3. **Chercher la cause** : dans la console Firebase, regardez ce qui manque ; dans Vercel, ouvrez les Logs.
4. **Si une clé a pu fuir**, supprimez-la d'abord (J.4).
5. **Vérifier la dernière sauvegarde.** Téléchargez-la, puis :
   - `npm run sauvegarde -- --verifier fichier.ytsv` vérifie qu'elle s'ouvre ;
   - `npm run restauration -- fichier.ytsv` l'essaie dans les émulateurs.
6. **Recharger dans le vrai projet** : `npm run restauration -- fichier.ytsv --prod --oui`. Ajoutez `--comptes` si des comptes ont disparu.
7. **Lever le verrou** : `npm run verrou -- --lever --prod`.

**Ce qui peut se perdre** : ce qui a été créé entre la dernière sauvegarde, de la nuit, et la chute. Avec la récupération à un instant donné (forfait Blaze, J.3), on remonte à la minute près.

**Si c'est une fausse alerte**, par exemple si vous avez vous-même effacé des données dans la console : lever le verrou suffit.

### J.7 Les fichiers

| Fichier | Rôle |
|---|---|
| `.github/workflows/sauvegarde.yml` | La sauvegarde de chaque nuit, gardée 30 jours |
| `.github/workflows/alarme.yml` | L'alarme toutes les 5 minutes |
| `scripts/sauvegarde.mjs`, `scripts/restauration.mjs`, `scripts/verrou.mjs` | Sauvegarder, restaurer, poser ou lever le verrou (`npm run sauvegarde`, `npm run restauration`, `npm run verrou`) |
| `scripts/lib/archive.mjs` | Le format et le chiffrement des sauvegardes (AES-256-GCM) |
| `src/app/api/surveillance/route.ts` | L'adresse que GitHub appelle |
| `src/lib/security/` | Les règles de l'alarme et l'envoi des alertes |
| `src/lib/db/core.ts`, `src/lib/db/system.ts` | Le verrou, que chaque fonction d'écriture vérifie, et les comptages |
| `src/lib/db/lock.test.ts` | Un test qui échoue si une future fonction d'écriture oublie le verrou |
| `src/lib/db/alarm.emulator.test.ts` | L'alarme essayée de bout en bout sur les émulateurs |

---

## K. Les codes par e-mail : Firebase seul, ou un service d'envoi ? (28 novembre 2026)

**La question :** faut-il passer par un service tiers pour envoyer les codes de vérification (inscription, mot de passe oublié), ou Firebase peut-il les envoyer lui-même ?

**Ce que Firebase sait envoyer seul, gratuitement :**
- un e-mail avec un **lien** à cliquer (vérifier l'adresse, changer le mot de passe, se connecter sans mot de passe) ;
- pas de **code à 6 chiffres** ;
- un e-mail presque sans mise en page : on change l'objet, le nom de l'expéditeur et quelques phrases, mais **ni logo, ni animation, ni notre modèle HTML** ;
- un expéditeur du genre `noreply@yeboue-tech.firebaseapp.com`, qui finit souvent dans les indésirables.

**Ce que Firebase envoie avec un code, mais pas par e-mail :** le code par **SMS**. Il est payant à chaque envoi, et exige le forfait Blaze avec une carte bancaire.

**Conclusion :** pour garder le code à 6 chiffres, la page `/verification` et un e-mail aux couleurs de Yéboué Tech, il faut un service d'envoi. Firebase ne le remplace pas.

| Service | Coût | Ce qu'il faut | Quand |
|---|---|---|---|
| **Gmail** (mot de passe d'application) | Gratuit, environ 500 e-mails par jour | Une adresse Gmail avec la validation en deux étapes | Tout de suite, sans nom de domaine |
| **Resend** (prévu dans le code) | Gratuit jusqu'à 3 000 e-mails par mois | Un nom de domaine vérifié | Dès que le domaine est acheté |

**Recommandation :** Gmail maintenant, Resend quand le domaine est acheté. Le changement se fait en un seul endroit : `src/lib/email/send.ts`.

**Décision finale, le même jour : Brevo.** Sur le compte Gmail tout neuf, Google refusait de créer le mot de passe d'application (« Le paramètre que vous recherchez n'est pas disponible pour votre compte »). Brevo est gratuit jusqu'à 300 e-mails par jour, et il suffit d'une clé et d'un expéditeur vérifié. Deux choses à savoir :
- **Sans nom de domaine**, l'expéditeur vérifié est une adresse Gmail. Brevo ne peut pas « authentifier » une adresse Gmail : il affiche donc une adresse à lui comme expéditeur. Le nom « Yéboué Tech » reste, et les réponses reviennent à l'adresse Gmail. Quelques e-mails peuvent arriver dans les indésirables tant que le domaine n'est pas acheté et authentifié dans Brevo.
- **Le blocage des adresses IP inconnues** (Brevo → votre nom → Sécurité → IP autorisées) doit rester désactivé : les serveurs de Vercel changent d'adresse, et Brevo finirait par les refuser.

Les deux réglages à mettre dans Vercel : `BREVO_API_KEY` (secret) et `BREVO_SENDER` (l'adresse vérifiée).

### Si le code n'arrive pas (29 novembre 2026)

Ouvrir `https://yeboue-tech.vercel.app/api/health` et lire le mot écrit après `email`. Il ne montre aucune clé.

| Mot | Ce que ça veut dire | Quoi faire |
|---|---|---|
| `pret` | Tout est réglé | Regarder les indésirables, puis Brevo → Transactionnel → Logs |
| `rien-de-regle` | Le site ne voit aucune des deux variables | Les ajouter en **Production** dans Vercel |
| `cle-absente` | `BREVO_API_KEY` manque ou est vide | L'ajouter |
| `expediteur-absent` | `BREVO_SENDER` manque ou est vide | L'ajouter |
| `cle-dans-expediteur` | La clé est dans `BREVO_SENDER` | Y mettre l'adresse e-mail, et changer la clé |
| `expediteur-invalide` | `BREVO_SENDER` n'est pas une adresse e-mail | Y mettre seulement l'adresse |
| `cle-smtp` | C'est la clé SMTP (`xsmtpsib-`) | Créer une **clé API** (`xkeysib-`) : SMTP et API → Clés API |
| `cle-refusee` | Brevo ne connaît pas cette clé | En créer une nouvelle et la recoller |
| `adresse-ip-bloquee` | Le blocage des adresses IP est actif | Brevo → Sécurité → IP autorisées → Désactiver pour les clés API |
| `compte-en-validation` | Brevo vérifie encore le compte | Attendre, ou écrire au support de Brevo |
| `envoi-pas-active` | Brevo n'a pas ouvert l'envoi sur ce compte neuf | Ouvrir un ticket au support depuis le compte Brevo |
| `expediteur-inconnu` | L'adresse n'est pas dans les expéditeurs de Brevo | L'ajouter dans Expéditeurs |
| `expediteur-non-verifie` | L'adresse n'est pas confirmée | Entrer le code envoyé par Brevo |
| `pret-expediteur-non-controle` | La clé et le compte sont bons, mais la clé n'a pas le droit de lire les expéditeurs | Essayer une inscription |
| `non-controlable` | La clé est bonne, mais elle n'a pas le droit de lire le compte | Brevo → Clés API → « ⋯ » → Modifier → **Compte : Lecture** |
| `brevo-injoignable` | Brevo n'a pas répondu | Réessayer cinq minutes plus tard |

**Les droits de la clé** (Brevo les demande à sa création) : accès **Restreint**, avec **E-mails transactionnels : Tout** et **Compte : Lecture**, le reste sur Aucun. Expiration : **aucune**. Brevo coupe quand même une clé qui n'a fait aucun appel réussi pendant 90 jours, et prévient 7 jours avant ; ouvrir `/api/health` compte comme un appel.

Après **tout** changement de variable dans Vercel, il faut refaire une mise en ligne (Deployments → la plus récente → « Redeploy ») : la version en ligne garde les variables qu'elle avait à sa construction.

---

## L. Les modèles : vingt au lieu de quatre-vingts, et des couleurs vraiment libres (29 novembre 2026)

**Accord donné le 29 novembre 2026** : commencer par les couleurs libres et Braise (1A), créer Crépuscule, Clef et Marbre (2A), garder le nom et l'idée des dix anciens (3A), ajouter les en-têtes de sécurité (4A). Tout est construit ; voir L.8 à L.10. Rien n'est en ligne avant « publie ».

### L.1 Vingt modèles, est-ce une bonne idée ?

Oui. Vingt modèles soignés se vérifient un par un (téléphone, ordinateur, avec et sans photos, couleur claire, couleur sombre) ; quatre-vingts, non. Et avec une palette libre, chaque modèle peut prendre beaucoup de visages différents.

C'est aussi le bon moment : il n'y a encore aucun client. Plus tard, un gérant qui a choisi son modèle ne devra pas le voir changer sans l'avoir demandé.

Dix-sept modèles existent. Il en reste **trois à créer**, et **dix à refaire**.

### L.2 Ce que la couleur change vraiment

Chaque modèle a été ouvert en ligne, sur un écran de téléphone, puis sa couleur est passée de Braise (`#F2622E`) à Indigo (`#3D4EAC`) sans recharger la page. Le chiffre est la part de la page qui change nettement de couleur. Une seule paire de couleurs a été essayée : ce sont des ordres de grandeur.

| N° | Modèle | Toute la page | Premier écran |
|---|---|---|---|
| 5 | Palace | 40 % | 48 % |
| 8 | Marché | 33 % | 57 % |
| 14 | Garba | 21 % | 27 % |
| 12 | Enseigne | 19 % | 52 % |
| 16 | Écolier | 19 % | 32 % |
| 13 | Pagne | 19 % | 28 % |
| 4 | Comptoir | 11 % | 40 % |
| 11 | Gbaka | 7 % | 7 % |
| 15 | Guirlande | 7 % | 7 % |
| 17 | Stade | 7 % | 8 % |
| 9 | Carnet | 5 % | 6 % |
| 1 | Braise | 3 % | 3 % |
| 2 | Ardoise | 1 % | 1 % |
| 3 | Table d'hôte | 1 % | 1 % |
| 6 | Magazine | 1 % | 1 % |
| 7 | Épure | 1 % | 1 % |
| 10 | Vitrine | 0 % | 0 % (un seul écran mesuré) |

- **Sept des dix premiers** ne changent presque pas : Braise, Ardoise, Table d'hôte, Magazine, Épure, Carnet, Vitrine.
- **Trois des sept récents** gardent aussi leur fond : Gbaka, Guirlande (toujours la nuit), Stade (toujours la pelouse verte).
- **Aucun** ne dépasse 40 %.

### L.3 Pourquoi

Un modèle ne reçoit qu'**une** couleur. Son fond, ses cartes et son texte sont écrits en dur dans son dessin : ils ne peuvent pas suivre.

### L.4 Les couleurs proposées

Aujourd'hui, le gérant a dix couleurs toutes prêtes et un petit rond « Une autre » qui ouvre le sélecteur du navigateur, pour une seule couleur. À la place :

- **Des palettes toutes prêtes** : un clic change ensemble le fond, les cartes, le texte et les couleurs.
- **Sa propre palette** : cinq couleurs (fond, cartes, texte, principale, seconde), chacune avec un vrai sélecteur : carré de nuances, barre de teintes, code `#FFFFFF`.
- **Le dégradé** : sur le fond, le bandeau du haut et les boutons, avec deux ou trois couleurs et la direction au choix.
- **Un garde-fou** : si le texte devient trop proche du fond, le site l'ajuste et le dit au gérant. Une carte illisible fait perdre des commandes.

Le QR Code continue d'utiliser la couleur principale.

### L.5 Les trois modèles à créer

Les trois suivants de la liste (Titrologie, Kraft, Awalé) sont tous pour les maquis, qui ont déjà huit modèles sur dix-sept. Les bars n'en ont qu'un, les hôtels et résidences aussi. D'où ces trois-là, pris dans `TEMPLATES.md` :

| N° | Modèle | Pour |
|---|---|---|
| 45 | **Crépuscule** : le soir sur la lagune, en papier découpé | Bars, lounges, rooftops |
| 61 | **Clef** : le tableau des clefs de la réception | Hôtels, résidences |
| 22 | **Marbre** : marbre sombre et filets de laiton | Restaurants haut de gamme |

### L.6 Dix pour les maquis, dix pour les bars et résidences, vingt pour les restaurants ?

Plus tard. Les premiers gérants montreront ce qui leur manque. D'ici là, tous les modèles restent ouverts à tous les établissements, et le tri par famille existe déjà dans l'écran Apparence.

### L.7 L'ordre proposé

1. Le moteur de couleurs (palette, sélecteur, dégradé, garde-fou) et **Braise** entièrement refait, pour juger sur du concret.
2. Les neuf autres anciens, par lots, chacun avec sa propre animation GSAP. Épure reste le plus léger : il sert aux petits téléphones et aux connexions lentes.
3. Les sept récents branchés sur la palette, en commençant par Gbaka, Guirlande et Stade.
4. Crépuscule, Clef et Marbre : vingt modèles.

Chaque étape s'arrête sur une version à regarder.

### L.8 Changer les polices sans alourdir le site, est-ce possible ?

Oui, parce que le téléphone du client ne télécharge **que les polices choisies**, jamais la liste.

- **32 polices** libres (Google Fonts), hébergées sur notre site : modernes, manuscrites, élégantes, d'affiche, rondes, machine à écrire. Une pour les **titres**, une pour les **textes** ; pour les textes, seules celles qui se lisent en petit sont proposées.
- **Le poids** : de 10 à 50 Ko par police, téléchargée une seule fois puis gardée par le téléphone. Une photo de plat en pèse autant.
- Dans l'écran Apparence, chaque nom s'affiche dans sa police grâce à un **extrait** de 2 à 10 Ko, qui ne contient que les lettres de la phrase d'exemple ; et seuls ceux du style affiché sont chargés.
- La police choisie vaut pour **toute la page du restaurant** : titres, textes, fiche d'un plat et panier. Elle ne touche pas au site de Yéboué Tech ni au tableau de bord.

### L.9 Ce qui a été construit (étape 1)

| Réglage | Détail |
|---|---|
| **Palettes** | 16 en aplats, 3 avec dégradé, plus « Celle du modèle » ; un clic change tout |
| **Couleurs libres** | Principale, bandeau, seconde, fond, cartes, texte : carré de nuances, barre de teintes, code (`#FFFFFF`, `F2622E`, `FFF`), pipette quand le navigateur l'a |
| **Dégradés** | Fond, bandeau, boutons : deux ou trois couleurs, huit directions. Éteints tant que le gérant ne les allume pas |
| **Polices** | Titres et textes |
| **Garde-fou** | Le texte reste lisible quoi qu'on choisisse, et l'écran dit ce qui a été ajusté |
| **Aperçu** | Il suit chaque geste sans se recharger ; sur téléphone, il s'ouvre par un bouton |

**Braise** est refait, en deux fois. La première version (étincelles, lueurs, éventail de photos) a été refusée par le fondateur : « ça fait trop IA ». La seconde part d'un objet, **le gril** : une grille posée sur la photo se lève à l'arrivée et redescend quand on s'en va ; chaque catégorie est une brochette dont les morceaux s'enfilent ; le prix est planté dans le plat sur un petit drapeau, qui s'agite quand on l'ajoute au panier. Que des aplats. La règle « rien qui fasse IA » est dans TEMPLATES.md.

### L.10 Ce qui a été construit ensuite (étapes 2 à 4)

**Réponse du fondateur** : le gril est accepté (« Parfait »). Demandes : la photo sur tout le haut de page, avec la grille ; plus de bloc sans images ; le fond de **tous** les modèles modifiable ; Épure moins simple ; de meilleures animations pour les anciens ; les trois nouveaux.

| Demande | Ce qui a été fait |
|---|---|
| Braise | La photo occupe tout le haut de page, sur téléphone et sur ordinateur, et la grille s'ouvre dessus. La planche a disparu : un plat sans photo a une tuile de couleur, son nom écrit en grand |
| Le fond de tous les modèles | Les vingt modèles lisent les couleurs du gérant : fond, cartes, texte, bandeau, seconde couleur, dégradés, polices. Un test vérifie que le texte reste lisible sur chacun avec chaque couleur proposée |
| Les dix anciens | Redessinés à partir d'un objet, chacun avec sa propre animation (tableau de la partie H). Plus aucune lueur, pastille, bande qui défile ni verre dépoli. Carnet garde son impression |
| Les trois nouveaux | Marbre, Crépuscule, Clef : vingt modèles |
| Les vignettes | Treize refaites ; chaque modèle a sa photo de couverture, pour que la galerie ne montre pas cinq fois la même |

Ce que le téléphone télécharge reste léger : un modèle n'envoie que ses styles, sa police et son dessin. La pierre de Marbre pèse 53 Ko, téléchargés seulement sur ce modèle.

---

## M. La commande, de bout en bout (29 novembre 2026)

Ce qui se passe quand un client touche « + », puis « Envoyer la commande ». Tout a été lu dans le code **et** joué pour de vrai sur la base de démonstration, avec un client et un gérant dans deux fenêtres. Rien n'a encore été essayé en ligne, sur le vrai Firebase.

### M.1 Le chemin normal (offre Menu + Commande, QR Code d'une table)

| Étape | Où | Ce qui se passe |
|---|---|---|
| 1 | Téléphone du client | Il scanne le QR de sa table : `/le-palmier/t/7-k3f9x2` (le numéro, et le code secret). La page sait que c'est « Salle — Table 7 » |
| 2 | Téléphone du client | « + » : le plat va dans le panier. **Rien ne part** : le panier vit seulement dans son téléphone |
| 3 | Téléphone du client | « Voir mon panier » : quantités, remarque (« sans piment »), total |
| 4 | Téléphone → serveur | « Envoyer la commande » : le téléphone envoie **quels plats, combien, et la remarque**. Jamais de prix |
| 5 | Serveur | Il contrôle : pas trop d'envois à la suite ; établissement en ligne ; offre et abonnement qui permettent la commande ; table existante ; chaque plat existant, en stock, avec un prix |
| 6 | Serveur | Il relit les prix dans la base et calcule le total lui-même : un client ne peut pas changer un prix |
| 7 | Serveur → base | En une seule opération : la commande est écrite (table, plats, prix du moment, total, remarque, état « Nouvelle »), et le compteur du jour prend +1 commande et le montant |
| 8 | Écran « Commandes » | Il écoute la base en direct : la carte apparaît toute seule. Mesuré : **0,3 seconde** en local |
| 9 | Personnel | Accepter → Prête → Servie, ou Refuser avec un motif, ou Annuler une commande acceptée. Le serveur vérifie les droits et refuse tout saut d'étape : deux serveurs ne peuvent pas traiter la même commande deux fois |
| 10 | Téléphone du client | Sa page de suivi change toute seule et vibre. Mesuré : 1,7 à 3,6 secondes en local |
| 11 | Téléphone du client | Une fois servi : note de 1 à 5, un mot, et le lien Google si la note est bonne |

**Le paiement n'est pas dans ce chemin.** Le client paie comme aujourd'hui, en espèces ou mobile money, à table ou à la caisse.

Une commande refusée ou annulée est retirée du chiffre du jour.

### M.2 L'autre chemin : WhatsApp

Quand l'établissement a l'offre Menu, ou quand le client n'est pas passé par le QR d'une table, le bouton devient « Envoyer sur WhatsApp ». Le panier devient un message déjà écrit, au numéro du gérant ; le client doit encore appuyer sur Envoyer dans WhatsApp. Rien n'est enregistré chez nous, sauf un compteur.

### M.3 Ce qui est solide

- Les prix ne viennent jamais du téléphone.
- Personne ne peut écrire dans la base depuis un navigateur ; seul le personnel de l'établissement voit ses commandes ; un client ne voit que la sienne, par un identifiant impossible à deviner.
- Une rupture décidée à l'instant bloque l'envoi, même si le client a la page ouverte depuis longtemps.
- Le nom et le prix sont copiés dans la commande : changer la carte ensuite ne change pas les anciennes commandes.
- Base verrouillée par l'alarme, abonnement expiré, table supprimée : le client reçoit un message clair.

### M.4 Ce qui n'est pas prêt pour un vrai service

**A. À régler avant le premier restaurant**

| N° | Problème | Comment je le sais | Ce qui peut arriver |
|---|---|---|---|
| 1 | **L'alerte est trop faible** : une seule sonnerie de deux notes, seulement si la page est ouverte et si on a touché « Activer le son » | Essai : sans activer, 0 note ; en activant, une sonnerie puis plus rien pendant 25 secondes | Téléphone verrouillé ou autre application : personne ne voit la commande |
| 2 | **Le client est rassuré à tort** : « Le comptoir l'a bien reçue. Vous n'avez plus rien à faire », même si aucun écran n'est ouvert | Essai, écran fermé | Il attend pour rien et s'en va fâché |
| 3 | **L'écran du gérant affiche « En direct » sans Internet** | Essai : réseau coupé 12 secondes, toujours « En direct » | Le restaurant croit qu'il n'y a pas de commandes |
| 4 | **Le frein anti-abus compte par connexion** : 6 commandes par minute | Essai : la 7e est refusée, « Trop de commandes à la suite » | Toutes les tables du même Wi-Fi sont une seule connexion : en plein service, de vrais clients sont bloqués. Même chose avec les opérateurs mobiles, qui partagent une adresse entre beaucoup d'abonnés |
| 5 | **Le lien d'une table se devine** : `/t/1`, `/t/2`, `/t/3`… | Essai : tapé à la main, on peut commander | Fausses commandes envoyées de la maison. **À décider avant d'imprimer un seul QR Code** : le lien est dessiné dedans |
| 6 | **Pas de protection contre le double envoi** : si la réponse se perd en route, le client lit « n'a pas pu partir. Réessayez » alors que la commande est arrivée | Lu dans le code | La même commande part deux fois en cuisine |

**B. À améliorer ensuite**

| N° | Manque |
|---|---|
| 7 | Le panier se vide si la page se recharge (essai), et une fois revenu à la carte, le client n'a plus de lien vers sa commande (essai) |
| 8 | Pas d'horaires ni de bouton « pause » : on peut commander à 3 h du matin |
| 9 | Pas de numéro de commande ; trois commandes de la table 12 font trois cartes, sans addition commune |
| 10 | Les commandes disparaissent de l'écran au bout de 18 heures, et il n'y a pas d'historique |
| 11 | Le client ne peut pas annuler lui-même, même dans la minute |
| 12 | Serveurs, cuisine et bar voient la même liste ; pas d'impression de ticket |
| 13 | Pas d'options sur un plat (taille, accompagnement, cuisson) : seulement une remarque libre pour toute la commande |
| 14 | Petits défauts : un plat d'une catégorie masquée reste commandable par qui avait déjà la page ouverte ; les messages d'erreur sont en français même sur la carte en anglais |

### M.5 L'ordre proposé

1. **Fiabilité** (points 1 à 6, et 14) : sonnerie qui insiste jusqu'à ce qu'on accepte, notification sur les téléphones du personnel, écran qui reste allumé, vraie détection de la coupure, message honnête au client, frein par téléphone, code secret dans le QR de chaque table, envoi unique.
2. **Confort du client** (7, 8, 11).
3. **La table et l'addition** (9, 10).
4. **Cuisine, bar, options, impression** (12, 13) : après les premiers restaurants pilotes.

Chaque étape s'arrête sur une version à essayer.

### M.6 Les décisions prises

**Réponse du fondateur, 29 novembre 2026 : 1A, 2A, 3A, 4A.** La 5 (le groupe à une table) est à part : voir M.7.

| N° | Question | A (conseillé) | B |
|---|---|---|---|
| 1 | Pendant l'essai de 14 jours, la commande est-elle ouverte à tous ? Deux de nos documents se contredisent | **Oui, tout est ouvert** : le gérant goûte à la commande, et c'est l'offre à 25 000 F qui se vend | Non, seulement l'offre choisie (c'est ce que fait le code) |
| 2 | Qui prévenir quand l'écran est fermé ? | **Notification sur les téléphones du personnel** : gratuite. Sur iPhone, il faut ajouter le site à l'écran d'accueil | Seulement l'écran ouvert, comme aujourd'hui |
| 3 | Un code secret dans le QR de chaque table ? | **Oui** : sans le QR, pas de commande ; et un bouton pour changer le code d'une table | Non |
| 4 | Le client peut-il annuler lui-même ? | **Oui, tant que personne n'a accepté** | Non, il appelle un serveur |
| 5 | Regrouper les commandes d'une même table en une addition ? | **Oui** : un total par table, et « Payée » pour libérer la table | Non, chaque commande reste seule |

**Ce qui a été construit (nuit du 29 au 30 novembre 2026, pas encore en ligne)**

| Point | Ce qui a changé |
|---|---|
| **1. L'alerte** | La sonnerie tourne en boucle jusqu'à ce que quelqu'un réponde, même onglet caché. Un toucher n'importe où l'active ; un grand bandeau le demande tant que ce n'est pas fait. L'onglet annonce la commande, l'écran reste allumé |
| **2A. Notifications** | Un bouton « Activer sur ce téléphone » dans l'écran Commandes. Nouvelle commande, relance et annulation arrivent même téléphone verrouillé. Gratuit, sans service intermédiaire. Sur iPhone : ajouter d'abord le site à l'écran d'accueil |
| **2. L'honnêteté** | Le client lit « En attente de confirmation par le personnel ». Après deux minutes : « Personne n'a encore répondu, faites signe à un serveur », et sa page relance le personnel d'elle-même. Le gérant voit « Le client relance », en tête de liste |
| **3. La coupure** | Bandeau rouge au bout de 4 secondes, avec l'heure, et une autre sonnerie. L'écran se rebranche tout seul |
| **4. Le frein** | Par téléphone (6 par minute), par table (12), et très largement par connexion (90) |
| **5 et 3A. Le code** | Chaque QR de table porte un code secret. Sans lui : la carte, sans commande. « Protéger mes tables » pour les anciennes, « Changer le code d'un QR » pour les autres |
| **6. Le double envoi** | Chaque envoi a un numéro au hasard : renvoyé, il n'arrive qu'une fois. Même si la page se recharge, le client retrouve sa commande |
| **1A. L'essai** | Tout est ouvert pendant l'essai, quelle que soit l'offre |
| **4A. Annuler** | Le client annule tant que personne n'a accepté |
| **En plus** | « Suivre ma commande » sur la carte ; un plat d'une catégorie masquée ne se commande plus ; les messages sont dans la langue du client |

**Vérifié** : 151 tests rapides, 23 tests sur la base locale, et deux essais dans un vrai navigateur (25 points sur la commande, en provoquant chaque panne ; 11 sur les notifications, avec un faux service qui contrôle la signature et déchiffre). **Pas encore vérifié** : l'inscription d'un vrai téléphone auprès de Google ou d'Apple, possible seulement en ligne (ou sur le Chrome de l'ordinateur).

**À faire au moment de publier** : ajouter `PUSH_PRIVATE_KEY` dans Vercel (`npm run secret` en fabrique une), puis toucher « Protéger mes tables » dans chaque établissement qui a déjà des tables. Ne pas imprimer de QR Code avant.

### M.7 Le groupe à une table : le panier de la table

**La demande du fondateur.** Quatre amis à une table ne doivent pas envoyer quatre commandes séparées. Mais tous n'ont pas un téléphone ou une connexion : compter les personnes et attendre autant de commandes bloquerait tout. Et il ne faut pas allonger le parcours.

**La proposition : un seul panier pour toute la table**, comme le carnet du serveur. Tous ceux qui scannent le même QR remplissent le même panier. Rien ne part en cuisine avant que la table envoie ; puis un seul envoi, une seule carte au restaurant, un seul total.

| Cas | Ce qui se passe |
|---|---|
| Une personne seule | Les mêmes gestes qu'aujourd'hui |
| Un ami sans téléphone | Un autre commande pour lui (« Commander aussi pour un ami sans téléphone ») |
| Quelqu'un choisit encore | Le téléphone le dit ; on attend, ou on envoie quand même |
| Un ajout après l'envoi | Un « complément » : même carte, même total |
| Deux groupes à la même grande table | « Pas avec eux ? » : un geste, deux additions |
| Combien de personnes ? | D'abord proposé comme une case facultative du panier. **Retiré depuis : voir M.8** |
| L'addition | Le total de la table, et la part de chacun. « Payée » libère la table |

**Le poids** : pour que les téléphones se voient en direct, la page charge un module de 110 Ko, une seule fois, après l'affichage de la carte et seulement sur les pages de table. Une photo de plat en pèse autant.

**Une maquette cliquable** a été montrée le 29 novembre 2026 (quatre exemples, deux façons d'envoyer). Les questions posées alors, et leurs réponses, sont en M.8.

### M.8 Le verdict sur le panier de la table (30 novembre 2026)

**La demande du fondateur** : « Je ne suis pas encore spécialiste de la restauration. Fais une recherche approfondie sur toutes les questions, donne ton verdict : ce qu'on garde, ce qu'on retire, et pourquoi. » Le principe et les quatre questions posées (5.1 à 5.4) font cinq verdicts.

| N° | Question | Verdict | On garde | On retire |
|---|---|---|---|---|
| 5 | Un seul panier par table ? | **Oui** | Un panier, un envoi, une carte, un total | Le choix « seul ou en groupe » au départ |
| 5.1 | Qui envoie ? | **A : n'importe qui** | Le téléphone prévient si quelqu'un choisit encore | Le « J'ai choisi » obligatoire, et l'envoi réservé à un chef de table |
| 5.2 | Demander le nombre de personnes ? | **Ni A ni B : à personne** | Le nombre sert au moment de partager l'addition, et seulement là | La question, au début comme dans le panier |
| 5.3 | Des prénoms ? | **A : facultatifs** | Sans prénom : « Personne 1, Personne 2 ». Nouveau : « À partager » | Tout prénom, numéro ou compte obligatoire |
| 5.4 | Quand la table se libère ? | **A, corrigée** | « Payée » | Les « 4 heures » de la première proposition, sans dire depuis quand : comptées depuis le début, elles couperaient une table en plein repas |

#### Le principe : un seul panier

- [Papaya](https://www.papaya.co.th/online-ordering.md) (Thaïlande) fait exactement cela : un QR, un panier commun, et « la cuisine reçoit toute la table d'un coup au lieu de cinq tickets ».
- [Toast](https://support.toasttab.com/en/article/Guest-Experience-for-Toast-Mobile-Order-Pay) (États-Unis) : les invités partagent le même panier « pour que leurs commandes partent ensemble en cuisine ». Mais chaque client doit d'abord choisir « seul » ou « en groupe », puis « créer » ou « rejoindre » : des écrans en plus, qu'on ne prend pas.
- [Mews](https://help.mews.com/s/article/multiple-customers-on-the-same-order) (hôtels) : qui scanne le QR entre dans la commande ouverte.
- [Square, au Japon](https://squareup.com/help/jp/ja/article/8630) : même quand chacun paie à part au comptoir, la cuisine reçoit une seule feuille, et tous les plats de la table se préparent ensemble.
- L'autre école, celle de [HungryHungry](https://www.hungryhungry.com/en/blogs/qr-code-ordering-large-group-tables) : chacun envoie de son côté, tout tombe sur la même addition. Le total est bon, mais rien ne fait partir les plats ensemble. Or c'est le plus difficile avec un groupe : les retards donnent « des plats froids » et des convives qui attendent ([sunday](https://sundayapp.com/en-gb/handling-large-groups-with-qr-ordering/)).

#### 5.1 N'importe qui envoie

- Aucun système lu n'attend que chaque client valide sur son téléphone. Chez [Toast](https://support.toasttab.com/en/article/Guest-Experience-for-Toast-Mobile-Order-Pay), un seul membre envoie pour tous. Chez [Uber Eats](https://www.uber.com/us/en/business/solutions/eats/group-ordering/) et [Grab](https://www.grab.com/inside-grab/stories/grabfood-delivery-group-order/) (livraison), c'est le créateur du groupe.
- Le chef unique convient à une livraison. À table, il peut sortir, ne plus avoir de batterie ou de réseau : tout serait bloqué. Donc n'importe qui.
- « J'ai choisi » bloque dès qu'une personne oublie. Au Japon, des clients disent déjà oublier de toucher le bouton de confirmation ([enquête NEXER, Forbes Japan](https://forbesjapan.com/articles/detail/80180)).
- Le risque connu est que deux personnes envoient au même instant. Réponse : une seule commande part, l'autre téléphone lit « Awa vient d'envoyer ».
- Si quelqu'un envoie trop tôt : tant que le restaurant n'a pas accepté, le plat oublié rejoint la même commande.

#### 5.2 Le nombre de personnes n'est demandé à personne

- Sur 15 systèmes de commande à table lus, un seul le propose aux clients, en option : [StoreHub](https://care.storehub.com/en/articles/9684912-how-to-set-up-tables-and-qr-codes) (Malaisie). Et il prévient que ce nombre n'est pas fiable : pour un chiffre sûr, c'est le personnel qui doit l'entrer.
- Ailleurs, quand ce nombre existe, c'est le serveur qui l'entre en ouvrant la table ([Toast](https://support.toasttab.com/en/article/Order-by-Seat)), pour ses statistiques. Pas pour laisser partir la commande.
- Un nombre qui bloque est un piège (c'est ce que le fondateur avait vu). Un nombre qui ne bloque pas ne sert à rien au moment de commander. Et le serveur voit la table.
- Aux États-Unis, 35 % des visites au restaurant étaient faites par une personne seule ([NPD, 2019](https://www.qsrmagazine.com/news/npd-solo-diners-rise)) : une personne sur trois répondrait à une question inutile.
- En Chine, ce sont les étapes forcées qui ont fâché les clients : « cinq ou six minutes pour commander » ([Woshipm](https://www.woshipm.com/operate/5262047.html), [Quotidien du peuple](https://paper.people.com.cn/rmrbwap/html/2024-06/17/nw.D110000renmrb_20240617_1-11.htm)).

#### 5.3 Les prénoms, facultatifs, et « À partager »

- Utile : [Toast](https://support.toasttab.com/en/article/Group-Ordering-on-Toast-Mobile-Order-PayTM-INTERNAL) affiche les prénoms « pour que les serveurs sachent à qui est chaque plat ». Le métier appelle le contraire « la vente aux enchères » : « c'est à qui, le poisson ? » ([NCCO](https://www.ncco.com/?p=11245)).
- Jamais obligatoire : sur 1 200 Japonais, l'inscription ou l'application à installer est le premier reproche, 26,7 % chez ceux qui commandent par téléphone, 31,8 % chez les autres ([STORES](https://netshop.impress.co.jp/index%2Ephp/node/13754)).
- Le prénom sert à servir. Il est effacé quand l'addition est payée.
- « À partager » vient d'ici : on mange souvent autour d'un grand plat commun ([Jarnias](https://www.jarniascyril.com/expatriation/guide-moving-to-ivory-coast-expat/discover-local-gastronomy-culinary-guide-expats-ivory-coast/), [Sunheron](https://sunheron.com/blog/cuisine/what-to-eat-in-ivory-coast/)). Un tel plat n'appartient à personne : son prix se divise entre tous.

#### 5.4 « Payée », et une question au nouvel arrivant

- [Toast](https://support.toasttab.com/en/article/Enable-Auto-Close-or-Auto-Void-for-Check-Reconciliation) : par défaut, une addition non payée reste ouverte jusqu'au geste du personnel. Si on choisit la fermeture automatique, elle se fait à 4 h du matin, à part des vrais paiements. [GonnaOrder](https://gonnaorder.com/?p=35885) : fermer « dès que les clients ont payé et sont partis ». [Square](https://squareup.com/help/us/en/article/7680-self-serve-ordering-open-tabs-with-square-online) : 2 heures après la dernière commande.
- On reste environ 1 h à deux, 1 h 15 à quatre, 1 h 30 à 2 h à six et plus ([Restaurant365](https://www.restaurant365.com/blog/restaurant-table-turns/)), et plus longtemps au maquis (« ils peuvent rester longtemps », disait une patronne ou un patron d'Abidjan au [Christian Science Monitor](https://proof.csmonitor.com/1996/0118/18141.html) en 1996). Donc **4 heures après la dernière commande**, et non depuis le début. L'addition n'est pas effacée : elle passe dans « À encaisser ».
- **Aucune minuterie ne suffit.** À Hong Kong, en décembre 2025, d'après le récit d'une cliente, une inconnue s'est assise à sa table avant son départ, a scanné le même QR, et ce repas est allé sur son addition ; le restaurant a accepté de rembourser ([Stheadline](https://www.stheadline.com/zh-hans/food/3527719/港女葵芳午膳疑被人搭枱呃食霸王餐-埋单离场始知贵咗咁多-网民俾钱前要睇单)). D'où la question « Tu es avec eux ? », posée seulement à un téléphone inconnu, quand quelque chose est déjà parti ou qu'il y a deux additions à la table.
- Si la réponse est « Non, je viens d'arriver », le restaurant lit : « De nouveaux clients sont arrivés à cette table. Cette addition est-elle payée ? » L'oubli se rattrape tout seul.

#### Ce que la recherche a fait ajouter

1. **« + Ajouter » et « + Table » pour le serveur.** Au Japon, quand les deux existent, 16,3 % des clients choisissent le téléphone et 51,7 % le serveur ([NEXER, 300 personnes](https://forbesjapan.com/articles/detail/80180)). En Côte d'Ivoire, le ministre de la Transition numérique dit que le taux de smartphones « ne dépasse pas 40 % » ([novembre 2026](https://www.osiris.sn/cote-d-ivoire-un-programme-pour-rendre-les-smartphones-accessibles-a-25-usd.html)). Sans ce bouton, tout ce qui se commande de vive voix manque au total. [sunday](https://intercom.help/sundayapp-help/en/articles/16889100-what-is-hybrid) fait de même : une seule addition pour le serveur et le QR.
2. **« À partager »** (5.3).
3. **« Tu es avec eux ? »** (5.4).
4. **L'oubli rattrapé** (5.1).

#### Ce qu'on refuse d'ajouter

| Idée | Pourquoi non |
|---|---|
| La position du téléphone | À Kunming, en 2023, une photo du QR publiée par une cliente a déclenché pour 430 000 yuans de fausses commandes ; le restaurant a ensuite limité la distance ([China Daily](https://www.chinadaily.com.cn/a/202312/04/WS656dd404a31090682a5f15f7.html)). Mais cela demande une autorisation à chaque client. Chez nous, rien ne part en cuisine sans que le personnel accepte, et le code d'un QR se change |
| Un QR imprimé pour chaque client | [StoreHub](https://care.storehub.com/en/articles/9684912-how-to-set-up-tables-and-qr-codes) le fait (2 heures de validité). Il faut une imprimante et un geste par table. Peut-être plus tard, pour les grands restaurants |
| Payer d'avance, compte, numéro de téléphone | Étapes forcées : le premier reproche des clients |

#### Les règles exactes, pour construire

1. Un téléphone qui scanne rejoint le panier de la table sans question, si rien n'est encore parti et s'il n'y a qu'un panier.
2. Sinon, et seulement si ce téléphone n'en fait pas déjà partie : « Tu es avec eux ? », avec la liste des additions ouvertes et « Non, je viens d'arriver ».
3. « Pas avec eux ? » sépare un panier, en un geste.
4. Un panier jamais envoyé et sans geste depuis 30 minutes n'est plus proposé aux nouveaux téléphones. Ceux qui y étaient le gardent.
5. Avant d'envoyer, une seule alerte : « Awa choisit encore » (geste dans les 15 dernières secondes : plus long, l'alerte sortirait à presque chaque envoi) ou « Personne 3 n'a encore rien choisi ». On attend, ou on envoie.
6. Deux envois au même instant : un seul part.
7. Pas encore acceptée : l'ajout rejoint la commande, marqué « ajouté », et l'écran sonne. Déjà acceptée : « complément », sur la même carte.
8. La table peut annuler tant que rien n'est accepté (décision 4A).
9. Seul à table : exactement les gestes d'aujourd'hui.
10. « Partager » : la part de chacun, ou des parts égales. C'est le seul endroit où un nombre de personnes est demandé.
11. Le serveur ajoute à une table, ou ouvre une table où personne n'a scanné.
12. « Payée » ferme l'addition et efface les prénoms. Touchée par erreur : « Rouvrir ».
13. Après 4 heures sans commande, la table redevient libre et l'addition passe dans « À encaisser ». Si un téléphone de cette addition commande encore, elle se rouvre : la minuterie ne coupe jamais personne.

#### Ce que la recherche ne dit pas

- Presque tout vient des notices des fabricants. Aucune étude indépendante trouvée sur la commande à plusieurs, à table, et aucune enquête de terrain en Côte d'Ivoire. Un concurrent présent à Abidjan (Kolonell, agence de Dakar) n'explique pas ce qu'il fait d'un groupe, et ses chiffres ne citent pas de source.
- Quelques pages n'ont pas pu être ouvertes (DoorDash, me&u, Qashier). Pour Square (2 heures) et NPD (35 %), seul le résumé du moteur de recherche a été lu.
- Donc : construire, puis **vérifier avec deux ou trois restaurants pilotes**. Trois choses à regarder : combien de tables envoient trop tôt, combien de fois le personnel oublie « Payée », et quelle part des commandes passe par « + Ajouter ».

**La maquette version 2** applique tout cela, en sept situations.

### M.9 Ce qui a été construit (30 novembre et 1er décembre 2026)

Le fondateur a répondu « OK, construis » au verdict M.8. Les treize règles sont construites, plus trois découvertes en chemin :

| Découverte | Ce qu'on fait |
|---|---|
| **Le fantôme** : quelqu'un scanne, lit la carte et s'en va. Le client suivant, seul, devenait « Personne 2 » | Un téléphone regarde d'abord. Il ne compte comme une personne que s'il choisit, ou si sa page est ouverte pendant qu'un autre choisit |
| **Le message en retard** : sur un réseau lent, un choix peut arriver après l'envoi qu'il précédait, et remettre dans le panier des plats déjà en cuisine | Les messages d'un téléphone sont numérotés ; un vieux message ne change rien |
| **La remarque perdue** : Awa écrit « bien cuit », Koffi envoie | Chacun a sa remarque, elle part avec la commande et dit de qui elle vient |

Deux choses en plus : une commande **refusée ou annulée revient dans le panier**, avec la raison, sur tous les téléphones de la table ; et chacun peut corriger tout le panier, pour qu'un téléphone éteint ne bloque personne.

| Où | Quoi |
|---|---|
| `src/lib/orders/tab.ts` | Les règles, sans base ni écran |
| `src/lib/db/tabs.ts`, `src/app/api/table` | La base et son point d'accès |
| `src/lib/public/table-store.ts`, `src/components/public/table` | Le panier sur le téléphone |
| `src/components/public/tracker`, `order-tracker.tsx` | Le suivi : sa part, le total, le partage |
| `src/components/dashboard/orders`, `orders-board.tsx` | L'écran du restaurant : une carte par table, « + Ajouter », « + Table », « Payée » |

**Vérifié** : les tests rapides et ceux de la base locale, et un essai de 39 points dans six vrais navigateurs (trois amis, un inconnu à la même table, Internet coupé, deux envois au même instant). Un plat choisi par l'un apparaît chez l'autre en environ une seconde ; une commande arrive au restaurant en une demi-seconde (mesuré en local).

---

## N. Ce qu'il reste pour finaliser le site (1er décembre 2026)

### N.1 Bloquant : à faire avant le premier vrai restaurant

| N° | Quoi | Qui | Pourquoi |
|---|---|---|---|
| 1 | **Les photos en ligne** : forfait Firebase Blaze avec une alerte de budget, un bucket Storage, son rôle et son nom dans Vercel | Vous, guidé pas à pas ; j'essaie ensuite | Un restaurant ne peut pas ajouter la photo d'un plat tant que Storage n'est pas ouvert |
| 2 | **Les notifications** : `PUSH_PRIVATE_KEY` dans Vercel (`npm run secret`) | Vous | Sans elle, le bouton « Activer sur ce téléphone » n'apparaît pas |
| 3 | **L'essai en ligne, sur de vrais téléphones** : inscription, carte, tables, commande à deux téléphones, sonnerie, notification | Vous et moi | Tout est vérifié en local ; jamais avec un vrai téléphone et un vrai réseau |
| 4 | **Le nom de domaine** | Vous | Il est dessiné dans chaque QR Code : rien ne s'imprime avant |
| 5 | **Les pages légales** (mentions, confidentialité, conditions de vente) | Vous : le statut et l'adresse de l'entreprise. Moi : les textes et les pages | On garde des prénoms, des numéros et des paiements |
| 6 | **La sauvegarde et l'alarme** : les secrets GitHub et Vercel, et un déclencheur plus régulier que GitHub | Vous, guidé (section J) | Aucun secret n'est posé : les deux tâches s'affichent en vert et ne font rien |
| 7 | **Votre compte administrateur en ligne** | Vous, guidé | C'est lui qui enregistre les paiements |
| 8 | **Les finitions invisibles** : image de partage WhatsApp, page d'erreur en français, `robots.txt`, `sitemap.xml` | Moi | Aujourd'hui, un lien partagé n'a pas d'image, et Google n'a pas de plan du site |

### N.2 Avant d'encaisser

| N° | Quoi | Qui |
|---|---|---|
| 9 | L'adresse d'envoi des e-mails : celle du domaine, à la place de la personnelle | Vous, puis moi |
| 10 | Le compte qui reçoit l'argent (Wave, Orange Money), le reçu, les remises sur 3, 6 et 12 mois | Vous décidez, je construis |
| 11 | Le paiement en ligne (GeniusPay) | Plus tard : le paiement manuel suffit pour les premiers |

### N.3 Le confort du service (REPONSES.md M.4 B)

Dans l'ordre conseillé : les horaires et un bouton « pause » (on peut commander à 3 h du matin) ; l'historique des additions payées ; « Appeler un serveur » ; les options d'un plat (taille, accompagnement) ; la cuisine et le bar séparés ; l'impression des tickets. **Les horaires et la pause avant le premier restaurant ; le reste après.**

### N.4 Les pilotes

Deux ou trois restaurants, gratuits, pendant deux semaines. On regarde : combien de tables envoient trop tôt, combien de fois « Payée » est oublié, quelle part passe par « + Ajouter ».

### N.5 À décider

La carte de fidélité (promise au début, pas construite) ; les vraies photos du site vitrine ; une relecture de l'anglais ; la maquette définitive des e-mails.

---

## O. La page administrateur (1er décembre 2026)

Demande du fondateur : tout ce qui doit figurer dans sa page, et un **mode test réel**, en ligne, pour créer des tables, des QR Codes et essayer les menus sur de vrais téléphones. On revient à la section N dès que cette page est finie.

### O.1 La faille trouvée en ouvrant ce chantier

Les pages `/admin` n'étaient contrôlées que par leur cadre commun (le *layout*). Or Next.js calcule la page **en même temps** que son cadre : une personne non connectée était bien renvoyée vers la connexion, mais **les données de la page partaient quand même**, cachées dans la réponse. Vérifié en ligne sans rien afficher : une adresse e-mail lisible, celle du seul compte existant ; aucun établissement, aucun paiement.

| Corrigé | Comment |
|---|---|
| Chaque page d'administration contrôle la personne **avant de lire** | `requireSuperAdmin()` en première ligne |
| Un droit retiré compte **tout de suite** (avant : le cookie restait valable 14 jours) | `isSuperAdmin()` relit le compte à chaque demande |
| L'oubli ne peut plus revenir | `src/lib/auth/pages.test.ts` lit toutes les pages privées et toutes les actions d'administration, même celles à venir |

### O.2 Ce qui doit y figurer

✅ existe déjà · ➕ à construire

**1. Aujourd'hui (l'accueil)**
- ✅ Établissements, essais, abonnés, encaissé ce mois-ci ; à relancer ; derniers inscrits
- ➕ **Ce qui demande une action** : paiement à confirmer, inscrit bloqué au milieu de la création, restaurant sans scan depuis 7 jours, tables non protégées, message d'aide reçu
- ➕ **En direct** : les commandes en cours sur toute la plateforme, et celles qui attendent depuis plus de 5 minutes
- ➕ Une ligne « Tout va bien » ou « Attention » : e-mails, base, sauvegarde, notifications, photos
- ➕ Un e-mail (et une notification) au fondateur à chaque inscription

**2. Mode test** : voir O.3

**3. Établissements**
- ✅ Liste, recherche, filtre par état ; fiche ; ouvrir son tableau de bord (inscrit au journal) ; suspendre, rétablir ; 7 jours d'essai de plus
- ➕ Sur la fiche : la page dans un cadre de téléphone, ses QR Codes, ses chiffres (scans, commandes, dernière activité), l'étape où il est bloqué, l'équipe, les notes privées du fondateur
- ➕ Changer l'offre, choisir la date de fin, **offrir gratuitement** (pilotes), mettre en ligne ou hors ligne, changer l'adresse de la page (l'ancienne continue de marcher), changer de propriétaire
- ➕ **Créer un établissement pour un client**, puis le lui remettre par un lien : il choisit son mot de passe, le fondateur ne le connaît jamais
- ➕ Corbeille : supprimé, récupérable 30 jours, puis effacé
- ➕ Trier, étiquettes (pilote, offert, test), export en tableur

**4. Comptes**
- ✅ La liste, avec WhatsApp
- ➕ Recherche ; fiche : ses établissements et son rôle, e-mail confirmé ou non, Google ou mot de passe, dernière connexion
- ➕ Dépanner : renvoyer le code, envoyer le lien « mot de passe oublié », fermer ses connexions, bloquer, débloquer
- ➕ Supprimer le compte et ses données, ou les lui donner, s'il le demande (la loi le prévoit)
- **Jamais** : voir un mot de passe, ou se connecter à sa place sans trace

**5. Paiements**
- ✅ Enregistrer (Wave, Orange, MTN, Moov, espèces), liste, totaux ; un message WhatsApp de relance déjà écrit
- ➕ Le gérant touche « J'ai payé » et donne sa référence : le paiement attend une confirmation
- ➕ Annuler une erreur (la ligne reste, barrée), reçu à envoyer, remises 3, 6 et 12 mois, codes promo
- ➕ Ce qui doit rentrer ce mois-ci, qui est en retard, export en tableur

**6. Prospects**
- ➕ Les restaurants contactés : nom, quartier, numéro, état (contacté, a dit oui, rendez-vous, inscrit, non), date de relance
- ➕ Le message WhatsApp déjà écrit, avec un lien d'exemple ; un prospect qui s'inscrit est reconnu par son numéro

**7. Messages et annonces**
- ➕ Les demandes d'aide envoyées par les gérants, à traiter ou traitées
- ➕ Une annonce affichée dans tous les tableaux de bord (« Coupure prévue dimanche »), ou un e-mail à un groupe

**8. Statistiques**
- ➕ Inscriptions par semaine ; où les gens s'arrêtent (inscrit, création finie, premier scan, première commande, payé) ; scans et commandes ; modèles et quartiers les plus choisis

**9. Modèles**
- ➕ Les vingt, combien d'établissements utilisent chacun, en cacher un, les ouvrir

**10. Réglages du site** (aujourd'hui, écrits dans le code)
- ➕ **La date d'ouverture officielle** : l'essai des inscrits en avance démarre ce jour-là
- ➕ Inscriptions ouvertes, fermées, ou sur invitation
- ➕ Prix, durée de l'essai, délais après l'échéance, limites des offres
- ➕ Numéro WhatsApp du site, réseaux sociaux, numéros qui reçoivent l'argent
- ➕ Mode « en travaux »

**11. Santé du site**
- ✅ `/api/health` pour les e-mails, l'alarme et le verrou (par commande seulement)
- ➕ Sur un seul écran : e-mails, base, sauvegarde de la nuit, alarme, notifications, photos, version en ligne, quantité de la base utilisée
- ➕ Les dernières erreurs vues par les visiteurs
- ➕ Des boutons : « M'envoyer un e-mail d'essai », « M'envoyer une notification d'essai », « Verrouiller la base »

**12. Journal et sécurité**
- ✅ Chaque action d'administration, jamais effaçable
- ➕ Filtrer ; le détail avant et après
- ➕ **Double contrôle** : sur un nouvel appareil, un code reçu par e-mail en plus du mot de passe
- ➕ Une connexion d'administration dure 12 heures, pas 14 jours ; un e-mail à chaque nouvelle connexion ; la liste des appareils, avec « Fermer »
- ➕ Plus tard : des collaborateurs limités (aide, commercial, comptable)

### O.3 Le mode test, en vrai

De **vrais** établissements sur le **vrai** site et la **vraie** base, marqués « Test ».

| Bouton | Ce qu'il fait |
|---|---|
| **Créer un restaurant de test** | Choisir le type, le modèle, les zones et le nombre de tables, l'offre. La carte d'exemple est déjà remplie. Prêt en quelques secondes |
| **Scanner** | Le QR Code de chaque table en grand, à scanner avec plusieurs téléphones ; PNG, SVG et planche à imprimer |
| **Voir** | La page dans un cadre de téléphone, à côté de l'écran du restaurant |
| **Essayer les vingt modèles** | Passer d'un modèle à l'autre sur le même restaurant, en une touche |
| **Entrer comme** | Propriétaire, gérant, serveur ou cuisine : voir exactement ce qu'ils voient |
| **Envoyer des commandes** | 1, 5 ou 20 tables qui commandent, pour voir et entendre l'écran du restaurant |
| **Changer la date** | Essai à son premier jour, à 2 jours de la fin, expiré, commande coupée, hors ligne, suspendu, payé |
| **Remettre à zéro / Effacer** | Vider les commandes et les chiffres, ou tout supprimer |

Les règles : jamais comptés dans les chiffres ni dans l'argent ; jamais montrés à Google ; pas de relance ; étiquette « Test » visible du fondateur seulement ; `Effacer` ne marche **que** sur un établissement marqué « Test », jamais sur celui d'un client ; dix au plus. Deux limites : les QR Codes portent l'adresse `vercel.app` (parfaits pour essayer, à ne pas imprimer pour un client), et l'ajout de photos attend l'ouverture de Storage.

### O.4 Le compte administrateur

1. S'inscrire sur le site, comme tout le monde, avec l'adresse choisie et un mot de passe **neuf**. Un mot de passe écrit dans une conversation, un e-mail ou un WhatsApp ne sert plus : il en reste une copie. Celui d'un administrateur ouvre tous les restaurants.
2. Entrer le code reçu par e-mail : c'est ce qui prouve que l'adresse est bien à soi.
3. Dans le terminal du projet : `npm run admin -- adresse --prod`. La commande lit la clé dans le dossier « cles-secretes » et ne l'affiche pas.
4. Se déconnecter, se reconnecter, ouvrir `/admin`.

### O.5 L'ordre proposé

| Lot | Contenu | Pourquoi |
|---|---|---|
| **1** | Sécurité (12), mode test (O.3), établissements (3), comptes (4), accueil (1), réglages essentiels (10 : date d'ouverture, inscriptions, e-mail à l'inscription), santé (11) | De quoi tout essayer en vrai et accueillir les premiers inscrits |
| **2** | Paiements (5), messages et annonces (7) | Avant d'encaisser |
| **3** | Prospects (6), statistiques (8), modèles (9), prix et limites modifiables (10), collaborateurs (12) | Pour grandir |

### O.6 Ce qui a été construit (1er décembre 2026)

Le fondateur a demandé les trois lots d'un coup. **Les douze parties de O.2 et le mode test de O.3 sont construits.**

| Partie | Adresse | Ce qu'on y fait |
|---|---|---|
| La porte | `/acces-admin` | Nouvel appareil : un code par e-mail. Après 12 heures : le mot de passe |
| Aujourd'hui | `/admin` | À faire, commandes en direct, à relancer, état du site |
| Mode test | `/admin/test` | Créer un restaurant, scanner, entrer comme, envoyer des commandes, changer la date, essayer les 20 modèles, remettre à zéro, effacer |
| Établissements | `/admin/etablissements` | Fiche, offre et date, mois offerts, adresse, propriétaire, notes, corbeille, tableur ; **créer pour un client** et le lui remettre |
| Comptes | `/admin/comptes` | Renvoyer un code, fermer les connexions, bloquer, remettre ou effacer ses données |
| Paiements | `/admin/paiements` | Confirmer « J'ai payé », reçus, annuler une erreur, retards, codes promo, tableur |
| Prospects | `/admin/prospects` | Liste collée d'un coup, message WhatsApp prêt, relance prévue, reconnaît celui qui s'inscrit |
| Messages | `/admin/messages` | Répondre aux gérants (`/app/{id}/aide` chez eux), annonces, aussi par e-mail |
| Statistiques | `/admin/statistiques` | Où les gens s'arrêtent, inscriptions, scans, commandes, modèles, quartiers |
| Modèles | `/admin/modeles` | Combien d'utilisateurs, cacher, montrer |
| Réglages | `/admin/reglages` | Date d'ouverture, inscriptions, alertes, prix, remises, délais, numéros, réseaux, travaux |
| Santé du site | `/admin/sante` | Six voyants, essais d'e-mail et de notification, erreurs des visiteurs, taille de la base, verrou d'urgence |
| Journal | `/admin/journal` | Filtrer, ancienne et nouvelle valeur |
| Sécurité | `/admin/securite` | Appareils, collaborateurs (aide, commercial, comptable) |

**Trois points de la section N sont faits en même temps** : l'essai qui démarre le jour de l'ouverture, l'e-mail (et la notification) à chaque inscription, et la page d'erreur en français.

**Ce qui a été choisi sans le demander** :
- Un paiement ne s'efface jamais : il se barre, et l'abonnement revient où il était.
- « En travaux » ne coupe jamais les cartes ni les commandes : seulement les modifications des gérants.
- Le verrou d'urgence se ferme depuis le site, mais ne se rouvre que depuis l'ordinateur du fondateur : qui aurait pris l'administration ne pourrait pas le rouvrir.
- Un établissement ne s'efface pour de bon qu'après 30 jours de corbeille, et c'est la base qui le refuse avant, pas l'écran.
- La marque « fondateur » ne se donne pas depuis le site, même par le fondateur.
- Les e-mails d'une annonce sont limités à 150 : Brevo en donne 300 par jour, et les codes d'inscription passent d'abord.

**Vérifié en local** : 351 tests rapides, 86 essais de la base (25 neufs), le panier de la table (39 points sur 39), les 20 modèles, et un parcours de 101 points sur 101 dans de vrais navigateurs (le fondateur, un gérant, une cliente qui reprend son restaurant, un inconnu, un téléphone). **Pas essayé** : sur le site en ligne, avec de vrais e-mails et de vrais téléphones.

**À la publication** : les règles Firestore n'ont pas changé, rien à déployer à part le site. Ensuite, le compte administrateur (O.4) : sur le premier appareil, un code arrivera par e-mail. S'il n'arrive pas : `npm run admin -- adresse --prod --code`.

### O.8 Ce qui est fait de la section N (3 décembre 2026)

| N° | Quoi | État |
|---|---|---|
| 1 | Les photos | Le fondateur suit les 4 étapes (Blaze, Storage en `us-central1`, rôle « Storage Object Admin », nom du bucket dans Vercel). Le voyant de « Santé du site » contrôle avec ce rôle-là |
| 8 | Image de partage, page d'erreur, `robots.txt`, `sitemap.xml` | **Faits.** L'image est `src/app/opengraph-image.png` (`node scripts/share-image.mjs` la refait) ; la page d'un restaurant partagée montre sa photo de couverture ; le plan du site liste les cartes en ligne |
| N.3 | Heures de commande et pause | **Faites** (ARCHITECTURE.md §6.12) : Informations, « Heures de commande » ; Commandes, « Pause » |

**Deux défauts trouvés en essayant, corrigés** :
- Un compte bloqué une seconde à peine après s'être connecté gardait sa connexion une fois débloqué : Firebase ne date une connexion qu'à la seconde près. La fermeture est maintenant arrondie à la seconde suivante (`src/lib/auth/cutoff.ts`), et débloquer oblige aussi à se reconnecter.
- Après « Enregistrer », trois formulaires (heures de commande, « J'ai payé », paiement côté administration) pouvaient afficher autre chose que ce qui était choisi : React les vidait. Ils gardent maintenant ce qui est saisi (`useKeptForm`).

**Pourquoi `us-central1` pour les photos** : depuis 2024, seuls trois emplacements américains donnent la part gratuite (5 Go rangés, 100 Go envoyés par mois). En Europe, tout se paie dès le premier Go. La distance ne se sent pas : chaque photo est gardée un an par le navigateur et par le relais de Vercel.

### O.9 Les photos chez Vercel, en attendant une carte bancaire (4 décembre 2026)

Google a refusé la carte prépayée (`OR_CCR_104` : « Les cartes prépayées ne sont pas acceptées »). Le fondateur a choisi de ranger les photos chez **Vercel Blob** en attendant d'ouvrir un compte bancaire.

| Chiffre | Ce que ça veut dire |
|---|---|
| **1 Go rangé** | La place totale du magasin, qui ne se vide pas chaque mois. Une photo de plat existe en deux tailles, environ 200 Ko : environ 5 000 plats en photo, tous restaurants réunis |
| **10 Go envoyés par mois** | Le va-et-vient vers les téléphones. Une photo ne sort du magasin qu'une fois : ensuite, le relais de Vercel et chaque téléphone la gardent un an |
| **1 000 photos ajoutées par mois** | Les entrées, remises à zéro chaque mois : environ 25 restaurants qui remplissent toute leur carte |

Au-delà, Vercel ne facture pas : il **bloque** les photos 30 jours. « Santé du site » montre où on en est, passe à l'orange à 70 %, au rouge à 90 %.

**Le jour du passage chez Google** : ouvrir Firebase Storage (Blaze avec une vraie carte, `us-central1`, rôle « Storage Object Admin »), recopier les fichiers sous les mêmes noms, retirer l'espace Vercel du projet. Aucune adresse ne change : aucune carte de restaurant n'est à refaire.

**Réglage dans Vercel** : projet, **Storage**, **Create Storage**, **Blob**, accès **Private**, région **Paris**, cocher **Add a read-write token env var**, **Create**. Vercel pose lui-même la clé dans le projet.

### O.7 Après la page administrateur

On reprend la section N : les photos (Firebase Blaze et Storage), `PUSH_PRIVATE_KEY` dans Vercel, les secrets de la sauvegarde et de l'alarme, le domaine, les pages légales, l'image de partage WhatsApp, `robots.txt` et `sitemap.xml`, les horaires et la pause, puis les essais avec de vrais téléphones. « Santé du site » montre en rouge ce qui manque encore.

---

## P. Graphify et Obsidian : qu'est-ce que ça changerait ? (3 décembre 2026)

### P.1 Graphify
Un programme en Python (il faut Python 3.11 ou plus, et `uv`). Il lit tout le code et en fait une carte : quel fichier appelle quoi. Pour Claude Code, il s'installe comme une commande, `/graphify`, et ajoute des règles qui poussent l'assistant à consulter la carte avant d'ouvrir les fichiers.

| Ce que ça apporte | Ce que ça coûte |
|---|---|
| Sur un très gros projet, l'assistant trouve plus vite où est chaque chose | La carte vieillit à chaque modification : il faut la refaire, sinon elle trompe |
| Une page qui montre le projet en dessin | Un dossier `graphify-out/` dans le projet, à exclure du dépôt, qui est public |
| | Ses règles changent la façon de travailler de l'assistant, et peuvent toucher `AGENTS.md` |
| | Les documents (et non le code) sont analysés par un modèle d'IA ; son service en ligne, lui, enverrait le projet chez un tiers |

**Verdict** : pas maintenant. Le projet compte près de 400 fichiers de code, bien rangés, avec `ARCHITECTURE.md` et `AGENTS.md` : l'assistant y trouve déjà tout en quelques secondes. Le gain serait faible, et une carte périmée ferait plus de mal que de bien.

### P.2 Obsidian
Une application à part, pour lire et écrire des notes en Markdown. Elle ne s'installe pas dans VS Code, et ne change rien pour Claude Code. Son dépôt `obsidian-skills` apprend seulement à un assistant à écrire dans les formats d'Obsidian.

**Ce que ça apporterait** : un confort de lecture pour `REPONSES.md`, `ARCHITECTURE.md` et les autres notes : sommaire, recherche, liens entre notes, aussi sur téléphone. **Précaution** : ouvrir le projet dans Obsidian y crée un dossier `.obsidian/`, à exclure du dépôt.

**Verdict** : utile si la lecture de ces longs documents est pénible ; sans effet sur le site, sur l'assistant ou sur la vitesse du travail.

---

## Q. Un écran par poste, et l'écran des commandes sur téléphone (9 décembre 2026)

### Q.1 Ce que tu as demandé
1. Sur Android, l'écran des commandes « n'est pas du tout responsif », surtout pour ajouter une commande.
2. Le cuisinier ne doit pas voir « Payée » : il ne sait pas si le client a payé. Il garde Nouvelle, En préparation, Prête.
3. Le serveur doit avoir sa page à lui.
4. Quand la cuisine touche « Prête », une notification part.

Tes réponses : « Prête » prévient **les serveurs** ; une nouvelle commande sonne **en cuisine et chez le gérant** (chez tout le monde s'il n'y a personne en cuisine) ; c'est **la cuisine** qui accepte ou refuse.

### Q.2 Qui fait quoi maintenant

| Geste | Propriétaire, gérant | Serveur | Cuisine |
|---|:-:|:-:|:-:|
| Voir les commandes, mettre en pause, marquer une rupture | ✓ | ✓ | ✓ |
| Accepter, refuser, dire « Prête », annuler | ✓ | seulement s'il n'y a pas de compte « Cuisine » | ✓ |
| Dire « Servie » | ✓ | ✓ | |
| « + Ajouter », « + Table », « Payée », « Rouvrir » | ✓ | ✓ | |
| Voir les prix | ✓ | ✓ | |

Pourquoi l'exception du serveur : beaucoup de maquis n'auront pas de téléphone en cuisine. Sans elle, les commandes resteraient « Nouvelle » jusqu'à ce que le patron passe. Dès qu'un compte « Cuisine » rejoint l'équipe, le serveur perd ces boutons tout seul.

Ce n'est pas seulement caché : le serveur du site refuse le geste si le poste ne le permet pas (« Ce geste revient à un autre poste. »). Les règles sont dans `src/lib/orders/stations.ts`, avec leurs tests.

### Q.3 Les trois écrans (même adresse : « Commandes »)
- **Cuisine** : des bons, sans aucun prix. « Nouvelles » (Accepter, Refuser), « En préparation » (Prête, Annuler), puis « Prêtes », qui attendent le serveur, sans bouton. Une commande prise par le serveur porte « Pris par le serveur ».
- **Salle** (le serveur) : « À servir » en tête, avec « Servie » ; puis les additions en cours, où il voit l'état de chaque commande ; « + Table », « + Ajouter », « Partager », « Payée ».
- **Propriétaire et gérant** : l'écran de toujours, avec tous les boutons.

### Q.4 Qui est prévenu, et comment
| Ce qui arrive | Notification sur le téléphone | Sur l'écran ouvert |
|---|---|---|
| Un client envoie, complète, relance ou annule | Cuisine, propriétaire, gérant (tout le monde s'il n'y a pas de cuisine). La cuisine ne voit pas le prix dans le titre. | La sonnerie insiste jusqu'à « Accepter » |
| Le serveur prend une commande de vive voix | Les mêmes, sauf lui | Une note chez la cuisine |
| La cuisine touche « Prête » | Les serveurs (le propriétaire et le gérant s'il n'y a pas de serveur) | Une note chez le serveur, une seule |

Pour recevoir les notifications, chacun touche « Activer sur ce téléphone » sur son propre téléphone, une fois.

### Q.5 Le téléphone
Essayé sur un écran d'Android de 360 px, avec de vrais touchers simulés. Ce qui gênait :
- **le premier toucher ne répondait pas** : il autorisait le son, et le grand bandeau orange « Touchez ici pour que ça sonne » disparaissait pendant que le doigt était posé. Toute la page remontait sous le doigt, et le bouton visé (« + Table », « + Ajouter », « Accepter ») ne recevait pas le clic. Le bandeau disparaît maintenant juste après le clic ;
- les boutons du service (« Payée », « + Ajouter », « Partager », « Pause », « Couper la sonnerie », « Oui, payée ») faisaient 36 px, sous le minimum de 44 px : ils font maintenant 44 px ;
- en bas d'une addition, le total, « Payée » et les deux autres boutons se cassaient sur deux lignes au hasard : le total et « Payée » d'abord, puis « Partager » et « Ajouter » côte à côte, à part égale ;
- dans « + Ajouter », le nom d'un plat était coupé (« Brochettes de p… ») dès qu'on en choisissait un : le prix passe sous le nom, qui garde toute la largeur ;
- quand le clavier s'ouvrait pour chercher un plat, il cachait le bas de la fenêtre : la page se rétrécit maintenant au-dessus du clavier ;
- la page « Aide » débordait à droite : le numéro WhatsApp passe à la ligne ;
- la croix des fenêtres et l'interrupteur « disponible » de la carte ont une zone de toucher de 44 px.

### Q.6 Pour l'essayer
1. Dans « Équipe », invite une deuxième adresse comme **Cuisine**, une troisième comme **Serveur**.
2. Ouvre chaque lien sur un téléphone différent (ou une fenêtre de navigation privée), crée le compte.
3. Commande depuis une table avec un quatrième téléphone : ça sonne en cuisine, pas chez le serveur ; « Accepter », puis « Prête » ; le serveur est prévenu et voit « À servir ».

Ce que l'essai sur ordinateur ne remplace pas : un vrai Android et un vrai iPhone, pour le son et les notifications.

---

## Sources des prix

- MenuPro : https://menupro.ci/
- Scanifood : https://scanifood.com/
- SamaMenu Pro : https://www.samamenu.pro/
- Menu Digital SN : https://menudigitalsn.com/
- Services internationaux : https://www.menutiger.com/blog/qr-code-menu-price
- GeniusPay : https://geniuspay.ci/pricing
