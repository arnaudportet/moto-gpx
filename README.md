# Moto GPX

Prototype perso : placer des étapes sur une carte, calculer plusieurs variantes d'itinéraire moto, les noter (sinuosité, part d'autoroute, durée) et exporter un GPX pour le Garmin Zumo XT2.

- Carte : MapLibre GL JS + tuiles OpenFreeMap
- Routage : serveur public Valhalla de FOSSGIS (`valhalla1.openstreetmap.de`, profil `motorcycle`, usage raisonnable : 1 requête/s)
- Recherche de lieux : Nominatim (OpenStreetMap)
- Export GPX : points d'étape (`wpt`), itinéraire avec points de passage et points de forme Garmin (`trp:ViaPoint` / `trp:ShapingPoint`) tous les N km, trace dense (`trk`)

Tout tient dans `index.html` (aucune compilation). Publié via GitHub Pages.

## Comment les variantes sont notées

Valhalla ne propose pas de critère « routes sinueuses ». L'app demande donc 5 réglages différents (rapide, équilibré, petites routes, campagne limitée à 70 km/h, au plus court), plus des alternatives quand il n'y a que deux étapes, puis mesure :

- **sinuosité** : somme des changements de cap (°) par km, sur la trace rééchantillonnée tous les 40 m ;
- **part d'autoroute** ;
- **durée**.

Le score (0 à 100) pondère ces trois mesures selon le critère choisi (Sinueux, Rapide, Petites routes).
