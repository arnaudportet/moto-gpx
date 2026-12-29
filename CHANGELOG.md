# Journal des versions

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et la numérotation [SemVer](https://semver.org/lang/fr/) : 1.0.1 pour une correction, 1.1.0 pour une nouveauté, 2.0.0 pour un changement qui casse les données enregistrées.

## [Non publié]

## [1.25.1] — 2026-12-29

### Corrigé
- Assistant : un tracé importé reste tel quel quand on demande des pauses, des pleins ou des nuits. Les pleins déjà posés par l'app faisaient croire à un autre voyage, et tout était recalculé.
- Assistant : les pleins déjà placés restent quand on ajoute des pauses.
- Assistant : le jour du départ choisi dans Étapes lui est transmis, au lieu de la date d'aujourd'hui. Une autre date écrite dans la conversation est reportée dans Étapes.
- Assistant : au-delà de 20 lieux, la fin du parcours n'est plus coupée.
- Carte : le tracé est dessiné avant tout le reste ; une panne d'affichage ailleurs ne peut plus le faire disparaître ni bloquer « Recalculer ».
- L'itinéraire choisi est analysé dès que l'assistant a fini (villes, tunnels, dénivelé, fermetures).

### Ajouté
- Si une demande à l'assistant remplace un tracé importé, un bouton « Revenir au tracé importé » le ramène.

## [1.25.0] — 2026-12-29

### Ajouté
- Étapes : le jour du départ se choisit à gauche de l'heure, avec les mêmes boutons que dans « Avant de partir ». Le jour et l'heure sont les mêmes des deux côtés. Le jour est gardé avec les favoris, les liens de partage et le trajet repris sur un autre appareil.

### Modifié
- Fermetures : une fois le jour choisi, chaque route est vérifiée au jour et à l'heure du passage, en comptant les journées d'un long trajet. Une route fermée en hiver disparaît d'un trajet d'été ; une route fermée la nuit indique l'heure du passage et les heures de fermeture de ce jour-là. Même tri dans Itinéraire, sur la carte et dans le roadbook.
- Sans jour choisi, toutes les périodes de fermeture restent affichées. Une condition que l'app ne sait pas lire reste « à vérifier ».

## [1.24.0] — 2026-12-29

### Ajouté
- Roadbook : la carte de la première page montre les mêmes repères que l'app (drapeaux, heures d'arrivée et de départ, étapes, stations, cols, tunnels, péages, gués, frontières, routes non goudronnées, fermetures), avec une légende.

### Modifié
- Roadbook : la carte occupe toute la largeur et la place libre de la première page, quel que soit l'écran.
- Roadbook : dans les tableaux, les cols et les étapes de guidage numérotées ont la même pastille que sur la carte.

## [1.23.1] — 2026-12-29

### Corrigé
- Très longs trajets (plus de 700 km à vol d'oiseau entre les étapes) : l'itinéraire choisi est de nouveau analysé après un recalcul, une étape ajoutée ou la réouverture de l'app. Dénivelé, cols, tunnels, péages et fermetures restaient absents sans fin. Les trajets et favoris déjà touchés se réparent à l'ouverture.
- Les autres itinéraires d'un très long trajet sont analysés quand on les choisit, et l'app le dit.
- Une analyse qui échoue affiche la raison et un bouton « Réessayer ». Un service de calcul muet est abandonné après 60 secondes, au lieu de bloquer l'analyse et les exports.

## [1.23.0] — 2026-12-29

### Modifié
- Carte : les horaires passent au-dessus des drapeaux, sur fond clair avec un bord à la couleur du drapeau, et ne sont plus cachés par les icônes de tunnel, de col ou de route. Départ et arrivée au même endroit ont chacun leur heure.
- Fin de journée : l'heure de départ du lendemain s'affiche aussi quand la carte a la place.
- Point rouge du profil : même étiquette, toujours devant les drapeaux et les icônes.
- Drapeau de fin de journée : le lit est dans le premier drapeau, sans rond blanc (carte, étapes, légende, aide, roadbook).
- « Cadrer » garde la place des heures : elles ne sortent plus de l'écran sur téléphone.

## [1.22.0] — 2026-12-29

### Modifié
- Passages de frontière à 2 km au plus l'un de l'autre : une seule ligne, « km 76 à 78 », dans le roadbook et dans l'onglet Itinéraire.
- Roadbook : un col au même endroit qu'une étape (150 m) est indiqué dans la ligne de l'étape. Les virages gardent chacun leur ligne.

## [1.21.0] — 2026-12-29

### Modifié
- Onglet GPX : impression, exports, copie et lien de partage sont grisés tant qu'un calcul est en cours. Une ligne dit ce qui se calcule encore, et les boutons se réactivent seuls à la fin.
- Si un service ne répond pas, les boutons se réactivent et l'app dit ce qui manquera dans les fichiers, avec un bouton « Réessayer ».

### Corrigé
- Roadbook (PDF) : l'impression attend le chargement de la carte et du logo, qui pouvait manquer sur Edge.

## [1.20.0] — 2026-12-29

### Modifié
- Avertissements regroupés partout (Itinéraire, carte, « Avant de partir », roadbook PDF, assistant) : le même avertissement qui se répète ou continue ne donne plus qu'une ligne, « km 273 à 323 ». Fermetures : même condition, 10 km au plus entre deux morceaux. Tunnels, péages, routes non goudronnées, gués, bacs : 2 km au plus.
- Fermetures écrites en phrases (« Fermée de novembre à avril. ») au lieu du code d'OpenStreetMap, dans les cinq langues.
- Itinéraire : chaque avertissement donne ses kilomètres ; toucher un endroit le montre sur la carte.

### Corrigé
- Une fermeture datée déjà terminée le jour du départ n'est plus signalée.

## [1.19.1] — 2026-12-29

### Corrigé
- Roadbook (PDF) : avec Safari, la dernière ligne d'une page pouvait encore déborder sur une page presque vide. Safari agrandit l'impression d'environ 5 % : chaque page garde maintenant une réserve en bas. Les lignes sont un peu plus serrées, toujours 19 par page au plus.

## [1.19.0] — 2026-12-29

### Modifié
- Un tracé importé garde toujours sa route d'origine et reste dans la liste, même quand on cherche des variantes, qu'on en choisit une autre, qu'on change un réglage ou qu'on recharge la page.
- Étape ajoutée ou déplacée sur un tracé importé : seule la zone autour d'elle est refaite, plus courte qu'avant. Posée sur le trait, elle ne change rien. Les autres étapes ne déplacent plus le tracé.
- Étape retirée d'un tracé importé : le tracé d'origine revient à cet endroit, au lieu d'un nouveau calcul entre les deux étapes voisines.
- Tracé importé : inverser le sens, ajouter le retour, retirer ou remplacer le départ ou l'arrivée garde la route du fichier.
- Itinéraire, « Potentiellement fermé » : trois fermetures visibles, les autres en faisant défiler. Toucher une fermeture la montre sur la carte.

### Corrigé
- Le nom d'un itinéraire (« Tracé importé », « Sinueux »…) suit la langue de l'app, y compris pour un parcours enregistré ou partagé dans une autre langue.
- Les noms d'étapes donnés par l'app (« Départ », « Étape 3 », « Arrivée ») suivent aussi la langue.

## [1.18.0] — 2026-12-29

### Modifié
- Roadbook (PDF) : environ moitié moins de pages, sans rien retirer. Les lignes sont plus serrées : 19 par page au lieu de 9 ou 10.
- Roadbook (PDF) : chaque jour commence sur une nouvelle page, par l'arrêt de la veille et son heure de départ. Les pages suivantes rappellent l'en-tête du tableau et le jour, avec « - Suite » (traduit dans les cinq langues).

### Corrigé
- Roadbook (PDF) : une étape n'est plus coupée entre deux pages, y compris avec Safari.
- Roadbook (PDF) : l'arrêt du soir n'est plus marqué du jour suivant.

## [1.17.0] — 2026-12-27

### Ajouté
- « Avant de partir » cherche les stations-service (ou les bornes) où s'arrêter : au bord de la route de préférence, toujours avant la limite d'autonomie, avec le vrai détour. Un bouton les ajoute au trajet.
- S'il n'y a pas de station avant la limite, l'app le dit : station sur la réserve, ou aucune station trouvée.

### Modifié
- Un plein n'est plus jamais placé sans station, y compris quand l'assistant le pose. Si la station est à l'écart, le tracé y passe vraiment et seul ce bout de route est refait.
- En conduite, une station ajoutée est annoncée comme un arrêt.
- Retirer une station à l'écart rend le tracé d'origine tel quel. Sur un tracé importé, ajouter une station ne change que les abords de la station.

## [1.16.0] — 2026-12-27

### Ajouté
- « Avant de partir » : autonomie de la moto choisie, avec les pleins ou recharges à prévoir et un bouton pour les placer sur le trajet ; sans moto, un bouton mène au garage. La présence d'une station n'est pas vérifiée.
- « Avant de partir » : arrivée de nuit, jour par jour, avec la partie du trajet concernée et la dernière heure de départ pour arriver de jour.

### Modifié
- « Avant de partir » : le bouton « Partir » reste visible quand la liste est longue.

## [1.15.0] — 2026-12-27

### Ajouté
- Le premier tracé s'affiche dès que le départ et l'arrivée sont connus, sans toucher « Calculer ».
- Premier lieu cherché, ou « Arrivée » sur la carte : le départ est votre position. Un bouton permet de partir de ce lieu à la place. Si la position est refusée ou introuvable, ce lieu devient le départ, comme avant.

### Modifié
- L'app n'est plus figée pendant tout le calcul : elle est rendue dès le premier tracé. L'analyse et les autres itinéraires continuent derrière, et le bandeau du bas l'indique. Changer une étape ou un réglage arrête cette recherche.
- Le trajet suit chaque étape ajoutée, remplacée ou retirée, sans « Recalculer ». Il est ajusté autour de l'étape si elle est proche du tracé, et refait en entier si elle est à plus de 5 km. Un changement de réglage, d'ordre ou de sens demande toujours « Recalculer ».
- « Très sinueux » montre d'abord la route « Sinueux », puis la remplace s'il trouve mieux.
- Le voile « Calcul en cours » n'apparaît que si l'attente dépasse 0,7 seconde.

### Corrigé
- Deux calculs lancés en même temps respectent la limite d'une demande par seconde du service de calcul.
- Une analyse terminée après une modification du tracé ne s'applique plus au nouveau tracé.

## [1.14.0] — 2026-12-27

### Ajouté
- Une seule échelle de sinuosité en quatre niveaux : Rapide, Équilibré, Sinueux, Très sinueux. Équilibré et Très sinueux sont de nouveaux calculs ; Très sinueux essaie de passer par des villages à l'écart et garde la route qui tourne le plus, avec 40 % de distance ou de durée en plus au maximum.
- Étapes : choix entre Trajet et Boucle en haut de l'onglet, avec les mêmes réglages et un bouton de calcul toujours visible en bas.
- Fiche « À éviter » : péages, autoroutes, grands axes, traversées de villes, très petites routes, non goudronné, ferries. Les icônes actives restent visibles dans l'onglet.

### Modifié
- Tous les réglages de route sont dans Étapes. Itinéraire garde les résultats et un rappel des réglages ; « Recalculer » n'y apparaît que si un réglage ou une étape a changé.
- La route du niveau choisi est sélectionnée et porte le badge « Conseillée » ; les autres suivent selon l'indice prioritaire. Si elle ne respecte pas une consigne, le niveau voisin prend sa place.
- Contourner les villes devient une seule case : les anciens niveaux donnaient presque toujours la même route.
- Le style d'un tronçon utilise les quatre mêmes niveaux. Dans les parcours enregistrés, « Petites routes » devient « Sinueux ».
- La boucle ne demande plus que le départ, la distance et la direction. Les cols et la pause café se demandent à l'assistant ou s'ajoutent comme étapes.

## [1.13.1] — 2026-12-27

### Modifié
- Favoris, « Calcul des itinéraires » : les boutons Virages et Note reprennent les pastilles des fiches d'itinéraire, avec les mêmes couleurs, la même icône et le même ordre. La priorité choisie est la plus grande.
- Fiches d'itinéraire : les virages restent à gauche et la note à droite, quelle que soit la priorité ; seule la taille change.
- Aide : ces pastilles et ce réglage sont expliqués dans les deux pages.

## [1.13.0] — 2026-12-27

### Ajouté
- L'aide tient maintenant en deux pages, dans les cinq langues : « Découvrir » présente l'app, ce qui a changé depuis le premier guide et la façon dont une route est notée ; « Mode d'emploi » montre chaque étape avec des captures numérotées.
- Lien vers ces deux pages depuis l'écran de présentation.
- `outils/captures-aide.mjs` refait toutes les captures et leurs repères quand l'app change.

### Corrigé
- Assistant : le texte d'explication sous la demande restait en français dans les autres langues.

## [1.12.1] — 2026-12-27

### Corrigé
- Lieux en haut de la carte : quand un trajet est affiché, ils sont pris sur ce trajet et non plus autour de vous. L'app préfère un lieu au bord de la route (moins de 500 m) à un lieu plus à l'écart, en préparation comme en conduite. Le kilomètre du parcours remplace la distance à vol d'oiseau.
- La liste des lieux s'ouvre sur « Sur le parcours » quand un trajet est affiché.

## [1.12.0] — 2026-12-27

### Ajouté
- GPX importé : les indications de virage sont ajoutées à la trace, avec noms de rues et ronds-points. Le mode conduite, le roadbook et la voix fonctionnent comme pour un trajet calculé ici. Un tracé importé avec une version précédente les reçoit au contrôle avant départ.
- La trace importée est nettoyée : arrêts et sauts du GPS retirés, enregistrement coupé complété par la route. La route du fichier n'est jamais changée. Sur un chemin inconnu de la carte, la trace reste telle quelle et le contrôle avant départ le signale.
- Routes de GPS qui gardent leur tracé détaillé dans les étapes : ce tracé est repris au lieu d'être recalculé.

### Corrigé
- Un GPX de plus de 29 étapes perdait les dernières, arrivée comprise. Elles sont maintenant réparties sur tout le parcours.
- Les points nommés d'un fichier qui ne sont pas sur la trace ne deviennent plus des étapes.
- Un fichier illisible est signalé, au lieu de ne rien faire.

## [1.11.1] — 2026-12-27

### Corrigé
- « Avant de partir » sur iPhone : le jour et l'heure ne se chevauchent plus. Ce sont maintenant deux vrais boutons, avec leur nom et un crayon qui montre qu'on peut les changer.

## [1.11.0] — 2026-12-27

### Ajouté
- Contrôle avant départ, en un seul écran : jour et heure du départ, cols et routes fermés à cette date, météo à l'heure du passage (15 jours de prévision), revêtement. Un toucher sur un point le montre sur la carte. Ce qui n'a pas pu être vérifié est dit clairement.
- Les conditions de fermeture d'OpenStreetMap sont comparées à la date du passage. Un col de plus de 1 500 m est signalé de novembre à mai, même si la carte ne dit rien.

### Modifié
- « Conduire » ouvre ce contrôle ; les conseils de conduite sont repliés dessous.
- La relecture de l'assistant utilise le jour de départ choisi.

## [1.10.0] — 2026-12-27

### Ajouté
- Préférences de calcul dans l'onglet Favoris, synchronisées avec le compte : nombre d'itinéraires proposés (1 à 5, 3 par défaut) et indice le plus important, la note sur 100 ou les virages sur 200. Ce choix décide quelles routes sont cherchées en premier, leur classement et celle qui est choisie.

### Modifié
- Le calcul s'arrête au nombre d'itinéraires voulu, au lieu d'en montrer jusqu'à 10. Une route refaite pour contourner une ville ou éviter un grand axe remplace la première au lieu de s'y ajouter.

## [1.9.4] — 2026-12-27

### Corrigé
- Grand écran : si l'application s'ouvrait avec le panneau replié, une bande blanche restait à droite de la carte. La carte prend maintenant toute la largeur dès le démarrage.

## [1.9.3] — 2026-12-26

### Corrigé
- L'icône d'un lieu se perdait quand l'assistant réécrivait le parcours, et manquait sur les étapes ajoutées avant la 1.9.2. Elle est maintenant gardée, ou retrouvée d'après la carte.

## [1.9.2] — 2026-12-26

### Modifié
- Un lieu ajouté garde son icône et sa couleur (pharmacie, restaurant, château…) : bouton « Arrêt » de sa fiche, repère sur la carte, liste des étapes, légende et roadbook.

### Corrigé
- Fiche d'un lieu touché sur la carte : « Arrêt » l'ajoute tout de suite aux étapes. Avant, il fallait encore choisir un type d'arrêt, sans que ce soit dit. Pour un point sans catégorie, ce choix est maintenant annoncé.

## [1.9.1] — 2026-12-26

### Corrigé
- Grand écran : le zoom, le thème, la langue et le fond de carte suivent le thème clair ou foncé, comme sur téléphone.
- iPad, app ouverte depuis l'écran d'accueil : ces boutons passaient sous la barre d'état.

## [1.9.0] — 2026-12-26

### Ajouté
- Compte : le trajet en cours passe d'un appareil à l'autre. Le dernier modifié est proposé sur les autres (« Reprendre ici » ou « Garder le mien ») ; rien n'est remplacé sans accord, et « Annuler » rend l'ancien trajet.

### Corrigé
- Un iPad sous Safari était nommé « Mac » dans la liste des appareils.

## [1.8.3] — 2026-12-26

### Modifié
- Pendant un calcul, l'app entière est figée sous un voile translucide et l'état s'affiche au centre, avec son avancement. « Prêt » apparaît en vert au même endroit, ou l'erreur s'il y en a une.

### Corrigé
- iPhone, app ouverte depuis l'écran d'accueil : bande vide en bas. La page est maintenant dimensionnée pour qu'iOS l'agrandisse jusqu'au bord ; la correction par mesure des 1.8.0 et 1.8.1 est retirée.

## [1.8.2] — 2026-12-26

### Corrigé
- Téléphone : la loupe restait affichée par-dessus le panneau relevé.
- Téléphone : le bouton d'aide (?) du panneau ne répondait pas au toucher.

## [1.8.1] — 2026-12-26

### Corrigé
- Mode conduite : l'app se figeait au lancement quand les lieux du parcours étaient déjà en mémoire.
- iPhone, app ouverte depuis l'écran d'accueil : la bande vide du bas restait affichée, la mesure de la page était fausse.

## [1.8.0] — 2026-12-26

### Ajouté
- Lieux : seize catégories (carburant, restaurant, point de vue, hôtel, toilettes…), autour de soi ou le long du parcours avec le détour estimé. « Ajouter » pose l'arrêt à sa place. Les lieux viennent du fond de carte OpenFreeMap, déjà utilisé ; Photon complète quand il y en a trop peu.
- Trois catégories au choix, avec une étoile, restent en haut de la carte avec la distance du lieu le plus proche. En conduite, seulement ceux qui sont devant. Avec un compte, le choix suit l'utilisateur.
- Téléphone : carte seule, le panneau se réduit à une pastille. C'est l'affichage au démarrage quand un parcours est déjà calculé.

### Modifié
- Téléphone : quand un parcours existe, la loupe ouvre la liste des lieux, qui contient la recherche d'adresse.

### Corrigé
- iPhone, app ouverte depuis l'écran d'accueil : bande vide en bas de l'écran.

## [1.7.1] — 2026-12-26

### Corrigé
- Téléphone, thème foncé : le bouton du menu et celui du thème devenaient blancs après un toucher.

## [1.7.0] — 2026-12-26

### Ajouté
- Mode conduite : le trajet guidé est en rose, d'une largeur qui suit le zoom et sous les noms de rues ; le parcours préparé reste visible en trait fin par-dessus.
- Mode conduite : en cas d'écart, l'app calcule un chemin de retour depuis la position, sans sauter d'arrêt. Le rose le suit et le guidage continue ; le parcours préparé n'est pas modifié. Sans réseau, la flèche vers le tracé reste affichée.

### Modifié
- Le fond « Paysage (essai) » s'appelle maintenant « Paysage ».
- Flèche de position plus petite, dont la taille suit le zoom de la carte ; anneau translucide.

### Corrigé
- Téléphone : le menu du fond de carte, du thème et de la langue était illisible en thème sombre et se fermait quand on touchait un choix. Les icônes suivent maintenant le thème clair ou foncé et restent ouvertes.

## [1.6.0] — 2026-12-26

### Modifié
- Téléphone, préparation du trajet : la carte d'abord. La recherche se réduit à sa loupe dès qu'il y a un départ et une arrivée, le thème, la langue et le fond de carte se rangent derrière un bouton, les autres boutons passent en colonne à droite, le panneau du bas est plus fin.
- Téléphone, mode conduite : bandeau du haut deux fois moins haut (un toucher l'agrandit), barre du bas plus fine.
- Nouvelle flèche de position en relief, avec un anneau, qui garde son volume quand la carte tourne.

### Ajouté
- Flèche du mode conduite au choix, sous « Mon garage » : lime (par défaut), bleue ou orange. Avec un compte, le choix suit l'utilisateur sur ses appareils.
- Mode conduite : « + » et « − », ou deux doigts, règlent la zone affichée. Le réglage est gardé.

## [1.5.0] — 2026-12-26

### Ajouté
- Fond de carte « Paysage (essai) » : relief ombré, couleurs adoucies, cols avec leur altitude, routes sinueuses et très sinueuses surlignées hors des villes. Le fond par défaut ne change pas.
- En mode conduite, ce fond garde le relief mais masque le surlignage des virages.

## [1.4.1] — 2026-12-26

### Corrigé
- Une étape au bout d'un aller-retour n'est plus sautée : la route y va et en revient, et la partie parcourue deux fois reste signalée. Seuls les petits écarts (étape posée à moins de 500 m de la route) et les points de passage posés par l'app pour une boucle sont encore coupés.

## [1.4.0] — 2026-12-26

### Ajouté
- « Mode conduite » (essai) : l'app guide sur la variante choisie, avec la vignette du prochain carrefour, la distance, la voix, la vitesse, les kilomètres restants et l'heure d'arrivée. La carte tourne dans le sens de la marche. En voyage de plusieurs jours, le but affiché est l'étape du soir.
- Hors du parcours ou en sens inverse, l'app prévient et montre la direction du tracé. Elle ne recalcule pas d'itinéraire.
- « Essayer en simulation » : le même écran sans rouler, jusqu'à 20 fois plus vite.
- Limites : écran allumé et app au premier plan ; la carte a besoin du réseau, les indications non.

## [1.3.2] — 2026-12-26

### Corrigé
- Plusieurs comptes sur un même appareil : chaque compte ne voit et n'enregistre que ses propres favoris, parcours, motos et goûts. Avant, ceux du compte précédent étaient ajoutés au suivant.
- La déconnexion retire de l'appareil les données du compte (elles restent sur le serveur), le trajet en cours et les recherches récentes.
- Les favoris créés sans compte ne sont ajoutés à un compte que si l'utilisateur le demande.

## [1.3.1] — 2026-12-24

### Ajouté
- L'assistant peut garder dans le garage la moto et l'autonomie que le motard lui donne, avec son accord.

### Corrigé
- Ajouter des pleins, des pauses ou des nuits par l'assistant garde la route affichée, même si elle a été calculée ou modifiée à la main.
- L'assistant ne donne plus de température (il ne connaît pas la météo) et sépare les réponses de deux questions.
- Le point rouge du profil de dénivelé s'efface 4 secondes après le dernier geste.
- Les kilomètres d'une journée et du parcours sont arrondis de la même façon.
- Recherche d'une adresse avec numéro : les rues proches de la carte, des étapes et des favoris passent d'abord.

## [1.3.0] — 2026-12-24

### L'assistant au-delà du trajet
- « Relire mon parcours » : l'app mesure les faits (heures de route par jour, durée sans arrêt, coucher du soleil, autonomie de la moto, points hauts, fermetures possibles, pays traversés), l'assistant en tire ses conseils et propose des corrections, sans rien changer seul.
- « Préparer le départ » : liste courte adaptée au voyage, à la saison et à la moto choisie.
- « Bilan de ma sortie » : quelques questions, puis vos goûts durables sont notés avec vos mots. Visibles et effaçables dans l'onglet Favoris ; ils n'ajoutent jamais rien à une demande.
- L'assistant sait changer le style d'un seul tronçon.

## [1.2.0] — 2026-12-24

### Ajouté
- Style par tronçon : entre deux étapes, la liste affiche distance et durée, et chaque tronçon peut être Rapide, Rapide et sinueux, Sinueux, Super sinueux ou Petites routes. Sans choix, il suit le réglage du trajet.
- « Créer une boucle » sans l'assistant ni compte : départ, distance, direction, cols, pause café.
- « Mon garage » : plusieurs motos, essence ou électriques, chacune avec son autonomie. L'app indique les pleins ou les recharges à prévoir (20 % de réserve) et les place sur le trajet à la demande. Synchronisé avec le compte. L'assistant connaît la moto choisie.

## [1.1.1] — 2026-12-24

### Corrigé
- Recherche d'adresse sur iPad et iPhone : l'étoile occupait toute la ligne, l'adresse ne pouvait pas être choisie et toucher la ligne retirait le favori. Un retrait par erreur s'annule désormais depuis le message.
- Toucher un nom de lieu sur la carte prend la position de ce lieu, et non celle du doigt.

### Modifié
- En tapant, vos adresses favorites et vos recherches récentes qui correspondent passent en tête.
- La fiche d'un lieu se ferme quand on ouvre la recherche.

## [1.1.0] — 2026-12-24

### La carte en main
- Toucher la carte ouvre la fiche du lieu (nom, adresse, coordonnées, favori) : départ, passage, arrêt ou arrivée ; un départ ou une arrivée déjà posés se remplacent ou se prolongent. « Ajout direct » garde l'ajout en un seul toucher.
- Toucher un repère ouvre la même fiche : heure, km et durée depuis l'étape précédente et jusqu'à la suivante, type, favori, suppression.
- Boutons « Annuler » et « Rétablir » (Ctrl ou Cmd + Z) : 25 dernières actions, tracé compris.
- « À éviter » : grands axes et très petites routes s'ajoutent ; péages et autoroutes sont clairement séparés. Une variante qui en garde est signalée. Non vérifié sur les trajets de plus de 700 km à vol d'oiseau. L'assistant sait utiliser ces deux réglages.
- Recherche : si un lieu est introuvable tel quel, l'app propose le plus proche, et l'assistant le fait confirmer ; coordonnées et liens de carte contenant des coordonnées acceptés ; réponses plus rapides.
- Ordre des étapes : on tire la poignée de la ligne (flèches au clavier).
- Corrigé : après ajustement du trajet, une étape voisine de l'arrivée pouvait être décalée sur le tracé.

### Modifié
- Voyage d'un point à un autre : le trajet est calculé d'abord, avec le départ, l'arrivée et les lieux demandés seulement, en plusieurs variantes (dont, sur les très longs trajets, d'autres chemins passant par une ville à l'écart). Pauses, pleins et nuits sont posés ensuite le long de chaque variante, sans changer la route. Changer de variante change aussi les arrêts ; « Recalculer » les repose. Un hôtel choisi ne recalcule que le morceau de route autour de lui.
- Assistant : outils plan_route et set_stop ; l'IA présente les variantes et laisse le motard choisir avant de chercher les hébergements.
- Mémoire du navigateur : les parcours sont enregistrés en version légère (trace, étapes, notes ; villes et dénivelé recalculés à l'ouverture), la dernière session ne garde que la variante choisie, les anciens parcours sont allégés une fois ; place utilisée affichée dans Favoris.
- Tracé importé : après ajout ou déplacement d'étapes, « Recalculer » ne refait que les tronçons autour des étapes qui ne sont plus sur le tracé et garde le reste (indice de virages conservé) ; le nom n'affiche plus le logiciel d'origine.
- Mode Sinueux : l'indice de virages pèse davantage dans la note /100 ; nouvelle variante « Sinueux + » qui essaie, tronçon par tronçon, des détours de part et d'autre et garde le plus tournant (au plus +40 % de distance).
- Étapes : déplacer une étape sur la carte ne recalcule plus rien ; le tracé reste tel quel jusqu'à « Recalculer ».
- Stations-service : recherche mise en pause pendant la bêta (trop lente sur les serveurs publics) ; le réglage d'autonomie est masqué.
- Étapes : ajouter une étape (toucher la carte, recherche, station-service) ou en supprimer une n'efface plus le tracé affiché ; il reste tel quel, avec un rappel « Recalculer », jusqu'au nouveau calcul. Une station ajoutée passe à « Ajoutée » et les autres restent disponibles. Avec un tracé affiché, la nouvelle étape se place à son endroit le long du tracé.
- Stations-service : sur les longs parcours, la recherche est découpée en tronçons d'environ 150 km et gardée en mémoire ; si OpenStreetMap (Overpass) ne répond pas pour un tronçon, recherche de secours par Photon ; les tronçons non vérifiés sont signalés.
- Import : bouton « Importer un GPX » aussi dans l'onglet GPX ; dans Favoris, « Importer » devient « Importer une sauvegarde » et accepte aussi un GPX (importé comme depuis « Importer un GPX »).
- Nom automatique du parcours : un code de 2 caractères tiré du tracé suit la date (ex. 261221-9T_Dangolsheim-Dangolsheim_130km), pour distinguer deux tracés différents avec les mêmes étapes.
- Assistant IA ouvert aux bêta-testeurs inscrits (10 demandes par jour chacun).
- Smartphone : la légende et le bloc POI tiennent dans une pastille « Légende · POI n » repliée, à côté de la pastille Dénivelé ; une seule des deux s'ouvre à la fois.
- Recherche : les « Recherches récentes » ont une icône d'historique et un bouton Effacer, pour ne plus les confondre avec les favoris (étoile).
- Modèle IA par défaut : Mistral Small 3.1 (retenu après le banc d'essai du 21 déc. ; GLM laissait le résumé vide).
- Résumé de l'assistant en trois courts paragraphes (parcours, points d'attention, idée d'ajustement), heures reprises telles quelles.
- Cols traversés : même pastille lime que les cols demandés, en plus petit, sur la carte et dans le bloc POI.
- Assistant : le bouton « Demander » devient « Envoyer » ; « Nouvelle demande » efface aussi les étapes et le tracé.
- Assistant : si un modèle ne renvoie pas la demande structurée du premier coup, l'app réessaie avant de basculer en mode agent (GLM échouait ici et partait sur 17 appels). Le résumé est rédigé à partir de faits lisibles (durée « 3 h 00 », pas de noms techniques).
- Modèle qwen3-30b retiré (abandonné par Cloudflare le 20 nov. 2026).
- Bloc Dénivelé plus compact (même largeur que le bloc POI, chiffres sur une ligne) ; la liste des cols passe dans le bloc POI.
- Boucle : une seule étiquette d'heures « 09:00 → 12:31 » au départ, au lieu de deux étiquettes superposées.

### Corrigé
- Assistant : pauses, nuits, heure limite et pleins ne sont posés que si le motard les demande (ses mots exacts sont vérifiés par l'app) ; sinon l'IA les propose en question. Les ajouter ensuite ne recalcule pas la route.
- Assistant : l'app refuse toute coordonnée qui ne vient ni du motard, ni d'un outil ; l'IA ne peut plus inventer un lieu ou faire croire qu'elle a ouvert un lien.
- « Le plus rapide » retient la variante la plus courte en temps. Les réglages changés par l'IA (critère, heure, autoroutes…) sont remis comme avant avec « Nouvelle demande » ou « Tout effacer ».
- Deux étapes éloignées de plus de 1 450 km sans étape intermédiaire : le trajet est maintenant calculé.
- « Tout effacer » et « Nouvelle demande » : le parcours effacé ne revient plus au rechargement de la page.
- Assistant : une réflexion trop longue de l'IA n'affiche plus d'erreur rouge sur un parcours prêt ; l'IA est relancée, sinon l'app écrit le résumé jour par jour.
- Boucle avec un seul col : ne revient plus par la même route et respecte mieux la longueur demandée.
- Assistant : recherche de lieux plus solide (requêtes espacées, gardées en mémoire, réessayées, second service en secours).
- Banc d'essai : s'arrête si la recherche de lieux est en panne et reprend là où il en était ; appels d'outils mal formés de certains modèles acceptés ; boucles plus rapides.
- Voyages de plus de 1 500 km à vol d'oiseau : calculés par tronçons au lieu d'être refusés par le serveur de calcul.
- « Au plus court » ignorait les consignes (péages, autoroutes, bacs, non goudronné) : corrigé. L'assistant choisit d'abord une variante qui respecte toutes les consignes et signale celles qui ne le sont pas.
- Résumé de l'assistant : cols introuvables annoncés clairement ; l'idée d'ajustement est fournie par l'app, en rapport avec le parcours.
- Boucles de l'assistant : la part de trajet en agglomération est mesurée avant de choisir la direction ; si la première direction dépasse 5 %, d'autres sont comparées et la moins urbaine est gardée.
- Contournement des villes : une étape (souvent le départ) en ville n'exempte plus toute la traversée, seulement ses abords (1,5 km). La note /100 tient compte des km en agglomération quand le contournement est actif.
- Résumé de l'assistant : un bon indice de virages est présenté comme un point fort, plus comme un avertissement ; les longs passages en ville et les cols introuvables sont signalés.
- Assistant, boucles : les points de passage qui guident la boucle étaient posés géométriquement sur un cercle, parfois en mer. Ils sont maintenant accrochés à une vraie route proche, et la direction de la boucle est choisie pour rester sur terre (8 points du cercle vérifiés). Ils prennent le nom du lieu et ne sont plus annoncés comme des étapes dans le résumé.
- Assistant : « ma position » (toutes langues) utilise la position GPS de l'appareil ; une simple réponse (heure, lieu) ne transforme plus une boucle en trajet A→B ; les champs déjà donnés (longueur, cols) sont gardés d'un tour à l'autre ; trajet de plus de 900 km à vol d'oiseau refusé avec un message clair ; messages d'erreur traduits.
- Consignes (péages, autoroutes, bacs, routes non goudronnées) : les étapes sont accrochées à une route conforme (une étape posée sur un chemin de terre ne fait plus passer par ce chemin) ; une variante qui ne respecte pas une consigne est signalée sur sa carte et pénalisée dans la note.
- Supprimer une étape tout juste ajoutée, avant « Recalculer », ne demande plus de recalcul : le trajet affiché est déjà à jour.
- Changer de langue pendant un calcul rechargeait la page et perdait le calcul : le choix de langue est bloqué pendant le calcul (le fond de carte et le thème restent libres, ils n'interrompent rien).
- Blocage quand le trajet restait affiché sans étapes (plus de recalcul possible) : on ne garde plus un trajet avec moins de deux étapes, et au chargement les étapes sont retrouvées depuis le dernier trajet.
- Mode sombre : péages, frontières, gués et bacs lisibles dans « Détails de la variante choisie ».
- Smartphone : trait gris au-dessus de la pastille « Légende » repliée.
- Les bêta-testeurs voyaient le menu « Modèle (gestionnaire) » et le bouton de téléchargement des conversations.
- Le curseur du dénivelé suit maintenant le survol du profil.
- Le point horaire du profil restait sur la carte après une nouvelle demande ou un changement de variante.
- Changer de variante pouvait laisser la carte, la légende et le dénivelé de l'ancienne variante.
- Mode sombre : l'icône et la longueur des tunnels étaient noires, donc invisibles.
- Durées affichées « 2 h 60 » au lieu de « 3 h 00 ».

### Ajouté
- Assistant : l'IA soumet les choix au motard au lieu de trancher (arrivée trop tardive, hébergements trouvés, détours), avec des réponses à toucher.
- Assistant pour tous : l'IA (DeepSeek V4.1-flash, 59/60 au banc d'essai) fait son plan elle-même, pose ses questions, découpe les voyages en jours et signale ce qui n'est pas respecté. L'ancien assistant à formulaire est retiré. Répondre à une question de l'IA ne compte plus dans les 10 demandes du jour.
- Gestionnaire : « mode libre » en essai (l'IA fait son plan avec des outils simples, pose ses questions, découpe un long voyage en jours) et banc d'essai de 10 demandes pour comparer les modèles. Les testeurs gardent l'assistant actuel.
- Modèles gardés : Mistral Small 3.1 (par défaut), Gemma 4, DeepSeek V4.1-flash ; les autres sont supprimés.
- Pendant un calcul, tout ce qui modifie le parcours est verrouillé (étapes, boutons, recherche, clics sur la carte, repères, trait) ; un feu rouge « Calcul en cours » s'affiche sous l'adresse avec l'étape du calcul, puis vert « Prêt » à la fin.
- Déplacer un tronçon : on tire le trait du trajet choisi (souris ou doigt) ; au relâchement, une étape de passage est ajoutée et seule cette partie est recalculée. Glisser une étape recalcule aussi tout de suite le trajet choisi, sur la plus petite partie. Les autres variantes ne changent qu'avec « Recalculer ».
- « Recalculer » après ajout, déplacement ou suppression d'étapes : le trajet choisi reste la base et n'est recalculé que sur la plus petite partie concernée (autour de l'étape, ou le seul tronçon d'une étape supprimée) ; il reste choisi, les autres variantes sont refaites à côté.
- Garde-fous contre les tracés aberrants : « Sinueux + » refuse les détours en cul-de-sac (aller-retour), toute variante avec un saut en ligne droite de plus de 4 km est écartée.
- Gestionnaire : tableau « Statistiques bêta » dans Favoris (comptes, dernière visite, appareils, parcours, demandes IA et notes, messages, partages), visible par le gestionnaire seul ; dernière visite enregistrée (migration 0007).
- Favoris : parcours et adresses dans une zone défilante avec recherche ; parcours triables (date, nom, distance) et rangeables dans des dossiers repliables (« Ranger dans un dossier »), synchronisés avec le compte.
- Étapes : toucher l'icône d'une étape intermédiaire ouvre le choix de son type : passage sans arrêt (guide seulement le tracé), pause (+30 min), lieu à voir (+15 min), plein (+10 min), col, ou fin de journée (le jour suivant repart à l'heure de départ). Le tracé n'est pas recalculé, les horaires et les jours se mettent à jour.
- Page d'échanges : « Mes messages », une copie personnelle de tout ce que le testeur a publié ou commenté (gardée même si le message est retiré de la page), téléchargeable en fichier texte.
- Bloc POI de la carte : liste complète de ce qui est repéré sur le trajet en cours (étapes demandées, cols traversés avec altitude et km, tunnels, péages, frontières, routes non goudronnées…), avec leur nombre. Les cols traversés ont aussi un petit repère sur la carte.
- Plafond global de l'assistant IA : au-delà de 50 000 neurons estimés par jour (environ 0,45 $), l'assistant se met en pause pour tout le site jusqu'au lendemain (variable AI_CAP). Le gestionnaire voit le message exact de Cloudflare en cas d'erreur.
- Roadbook à imprimer (PDF) depuis l'onglet GPX, façon roadbook de rallye : page de synthèse (carte, profil, étapes jour par jour, points d'attention), puis une ligne par carrefour avec distance totale et partielle, vignette du carrefour, indication, heure estimée et cap.
- Feuille de route (CSV) : symbole, description, distances et durées, partielles et totales.
- Autonomie de la moto : stations-service le long du tracé (OpenStreetMap), tronçons à risque en rouge (au-delà de 80 % de l'autonomie), pleins conseillés à ajouter comme étape.
- Lien de partage d'un parcours (créé par un inscrit, ouvert par tous en lecture seule, « Copier dans mes parcours »).
- Android : « Partager le fichier » passe par un lien direct vers le GPX, ouvrable dans une app de navigation.
- Page « Échanges des bêta-testeurs » (inscrits seulement) : idées, erreurs, améliorations, remarques, commentaires, statut géré par le gestionnaire.
- Page d'accueil au premier passage (rôle de l'assistant IA, points forts, « Essayer sans compte ») et 3 parcours exemples calculés en direct, en lecture seule : boucle de 120 km depuis Dangolsheim, Route des Crêtes jusqu'à Belfort, Grandes Alpes en 3 jours. Lien direct : ?ex=1, 2 ou 3.

### Ajouté
- Assistant IA en circuit court : la demande est d'abord traduite en paramètres (format JSON imposé), l'app construit elle-même la boucle ou le trajet (passages obligés compris), puis le modèle rédige le résumé à partir des seuls chiffres calculés. Environ 10 fois moins de texte envoyé au modèle. Modèle Mistral Small 3.1 ajouté au banc d'essai.

### Corrigé
- Assistant IA : recherche de lieux par Photon quand les serveurs Overpass sont en panne ; arguments envoyés en texte par les modèles ouverts remis au bon type ; appels identiques répétés signalés au modèle ; géocodage avec distance au centre de la carte et conseil quand rien n'est trouvé.

### Modifié
- Assistant IA : il tourne maintenant sur un LLM open source (GLM-4.7-Flash par défaut) hébergé par Cloudflare Workers AI et appelé par le serveur, sans clé API à fournir. Il est réservé aux inscrits, limité à 10 demandes par jour, et ouvert d'abord au gestionnaire (banc d'essai, choix du modèle). Les conversations sont enregistrées seulement avec l'accord du testeur, qui peut noter chaque parcours 👍/👎.
- Profil d'altitude affiché sur la carte, à côté de la légende, dès que les altitudes sont connues (repliable).
- Les informations d'autonomie s'affichent juste au-dessus de la saisie de l'autonomie.
- Barre du haut : le bouton GPX est retiré (« Calculer » reste quand un calcul est à faire).
- Tunnels tracés en noir bordé de blanc, avec une icône sur la carte pour chaque point d'attention.
- Autonomie de la moto déplacée dans les options du parcours, sous « Éviter les routes non goudronnées » ; cases à cocher rapprochées.
- Page de présentation : bouton pour la fermer, « Retour à l'app » quand on est connecté, bouton d'accès plus bas.
- Indice de virages calibré sur des routes réelles (×1,25, plafonné à 200) : autoroute ≈ 10, plaine ≈ 35, Route des Crêtes ≈ 120, Stelvio ≈ 145, Bonette et Turini ≈ 180.

### Corrigé
- L'heure de départ est enregistrée avec le parcours et revient quand on le recharge.
- Boutons de la carte relevés au-dessus des crédits ; champ email plus grand ; nom « Bikap GPX » dans les nouvelles passkeys.

## [1.0.0] — 2026-12-20 · publiée sur portet.me/ap_bikegpx

Première version complète sous le nom **Bikap GPX** (« Bike Application » et les initiales d'Arnaud Portet), avec son logo en lacets et sa favicon, testée en usage personnel sur iPhone, iPad et Mac.

### Carte et étapes
- Étapes posées au toucher ou par recherche d'adresse (Photon, Nominatim en secours), réordonnables, avec insertion là où elle rallonge le moins.
- Drapeaux de départ (vert) et d'arrivée (rouge) ; arrêts demandés (pause, col, lieu) en disque vert clair avec leur icône.
- Heure de départ en tête des étapes, et pour chaque jour suivant (par défaut celle de la veille) : heures de chaque jour et d'arrivée (J2, J3…) sur la carte, heure au point du profil d'altitude ou avec le curseur dessous. L'assistant la demande en premier si elle manque et l'enregistre toujours.
- Voyages sur plusieurs jours : étape « fin de journée » (double drapeau orange et pastille lit, symbole « Lodging » dans le GPX), liste découpée en jours avec distance et durée estimée. L'assistant marque les nuits et demande s'il doit chercher un hébergement.
- Déplacer une étape ne recalcule que les tronçons qui la touchent.
- Cinq fonds de carte gratuits, choix gardé : routière et claire (OpenFreeMap), topo (OpenTopoMap), satellite (Sentinel-2 cloudless d'EOX, usage non commercial), Top Plus (institut géographique allemand).
- Panneau repliable sur ordinateur et tablette ; thème automatique, clair ou sombre (bouton sous le zoom).

### Itinéraire
- Plusieurs variantes moto (Valhalla), notées sur 100 selon le critère choisi (sinueux, rapide, petites routes).
- Indice de virages de 0 à 200 : part du temps passée en courbe.
- Analyse des traversées de villes (feux, carrefours) et contournement automatique en trois niveaux.
- Allers-retours supprimés ; routes parcourues deux fois signalées et pénalisées.
- Plus de 10 étapes : calcul par tronçons.
- Détails de la variante choisie : tunnels, routes non goudronnées, péages, bacs et passages de frontière, avec leur position sur le parcours.
- Dénivelé : profil d'altitude, dénivelé positif et négatif, altitude maximale et cols franchis (service d'altitude Valhalla). Altitudes ajoutées au GPX.
- Routes potentiellement fermées : fermetures saisonnières ou à certaines heures décrites dans OpenStreetMap (Overpass).

### GPX
- Export avec étapes, points de passage et points de forme aux carrefours et gros virages, sous les limites courantes des GPS moto.
- Import d'un GPX existant, gardé tel quel comme variante.
- Nom automatique AAMMJJ_Départ-Arrivée_XXkm.
- Quatre formats par usage : GPS moto (étapes, points de forme, trace), GPX simple (sans extensions), Ancien GPS (route de 50 points au plus), KML.

### Assistant IA (préversion)
- Décrit une balade en français ; l'assistant cherche les lieux, place les étapes, calcule et choisit la variante. Il pose une question si une information essentielle manque.
- Pendant que l'assistant travaille, les étapes, réglages, recherche et repères sont verrouillés pour ne pas perturber son calcul.
- Fonctionne avec une clé API personnelle, gardée dans le navigateur.

### Langues
- Interface et guide en français, anglais, allemand, espagnol et italien. La langue suit l'appareil ; un choix manuel est sous le bouton de thème, sur la carte.
- L'assistant répond dans la langue de l'interface.

### Favoris
- Parcours et adresses favorites, export et import de sauvegarde.

### Limites connues
- Analyse des villes sur les longs trajets : le serveur public de routage refuse plus de 200 km par requête. L'analyse est découpée en tronçons de 180 km. Ce contournement sera remplacé par une vraie correction lors de la mise en place pour un public plus large (serveur de routage dédié).
- Le serveur public de routage limite à une requête par seconde : un calcul complet prend de 10 à 40 secondes.
- L'indice de virages est calibré sur des routes simulées ; il sera ajusté sur des routes réelles.
- Fonds de carte : le satellite (EOX) est sous licence non commerciale et OpenTopoMap demande un usage modéré. À revoir avant une ouverture au public.
- Fermetures et travaux en temps réel : pas encore intégrés. Prévu à la mise en ligne, côté serveur, avec les flux ouverts de chaque pays (aucune source gratuite ne couvre toute l'Europe).
- La clé API de l'assistant est stockée dans le navigateur ; elle passera côté serveur lors de la mise en ligne.
