# Bikap GPX

« Bike Application » et les initiales d'Arnaud Portet : un planificateur de balades moto.

Prototype perso : placer des étapes sur une carte, calculer plusieurs variantes d'itinéraire moto, les noter (sinuosité, part d'autoroute, durée) et exporter un GPX pour un GPS moto.

- Carte : MapLibre GL JS + tuiles OpenFreeMap ; relief du fond « Paysage » : Terrain Tiles (données ouvertes AWS, sans clé)
- Routage : serveur public Valhalla de FOSSGIS (`valhalla1.openstreetmap.de`, profil `motorcycle`, usage raisonnable : 1 requête/s)
- Recherche de lieux : Nominatim (OpenStreetMap)
- Météo du contrôle avant départ : Open-Meteo (sans clé, usage non commercial, 10 000 appels par jour)
- Export GPX : points d'étape (`wpt`), itinéraire avec points de passage et points de forme (extension de trajet `trp:ViaPoint` / `trp:ShapingPoint`, reconnue par la plupart des GPS moto) tous les N km, trace dense (`trk`)

L'app tient dans `index.html` (aucune compilation), avec les traductions dans `i18n.js` le guidage du mode conduite dans `ride.js` le contrôle avant départ dans `depart.js` et le nettoyage des GPX importés dans `trace.js`, sans dépendance à la page ni à la carte (tests : `npm test`). Publié via GitHub Pages.

## Comment les variantes sont notées

Valhalla ne propose pas de critère « routes sinueuses ». L'app demande donc 5 réglages différents (rapide, équilibré, petites routes, campagne limitée à 70 km/h, au plus court), plus des alternatives quand il n'y a que deux étapes, puis mesure :

- **sinuosité** : somme des changements de cap (°) par km, sur la trace rééchantillonnée tous les 40 m ;
- **part d'autoroute** ;
- **durée**.

Le score (0 à 100) pondère ces trois mesures selon le critère choisi (Sinueux, Rapide, Petites routes).

## Version portet.me/ap_bikegpx (comptes et synchronisation)

La même app est servie par un Worker Cloudflare séparé du site portet.me (`src/worker.js`, configuration `wrangler.jsonc`) :

- route `portet.me/ap_bikegpx*`, avec ses propres en-têtes de sécurité (carte, Valhalla, Photon et Nominatim autorisés) ;
- comptes sans mot de passe et sans email envoyé : l'email sert d'identifiant, une passkey (Face ID, Touch ID, Windows Hello, Android) prouve que c'est bien la personne ; un appareil connecté affiche un code à 6 chiffres pour en ajouter un autre ;
- adresses favorites et parcours gardés dans une base D1 (`migrations/`), synchronisés entre appareils.

Adresse en ligne : https://portet.me/ap_bikegpx/ (base D1 `ap-bikegpx`).

Déploiement automatique par `.github/workflows/deploy.yml` dès que les secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` existent sur le dépôt. Test en local : `npm install`, `npx wrangler d1 migrations apply DB --local`, `npm run dev`, avec un fichier `.dev.vars` contenant `RP_ID=localhost` et `ORIGIN=http://localhost:8787`.

Gestionnaire de la page d'échanges : secret GitHub facultatif `ADMIN_EMAILS` (un ou plusieurs emails séparés par des virgules), copié dans le Worker à chaque déploiement.

Sur GitHub Pages, l'app fonctionne sans compte (favoris gardés dans le navigateur).
