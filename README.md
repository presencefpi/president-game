# president-game

Jeu 3D de président de club (three.js r128), jouable sur téléphone.

## Cache et hors connexion
- `sw.js` garde sur l'appareil les modèles 3D, textures, images et pages après le 1er chargement : le jeu marche ensuite hors connexion.
- `asset-manifest.json` contient une empreinte par fichier. Quand un fichier change, seul celui-là est retéléchargé. La vérification se fait au plus toutes les 6 h.
- **Après chaque modification de fichiers, relancer :** `python3 outils/generer-manifeste.py` puis publier avec le reste (sinon les joueurs gardent l'ancienne version des fichiers modifiés).

## Ressources ajoutées
- `eclairage_public.glb` : lampadaires (textures réduites à 1024 px pour mobile).
- `chien1.glb`, `chien2.glb` : chiens (le tien + ceux de PNJ et d'habitants), chargés seulement quand ils sont près de toi.
- `pigeon.glb` : pigeons sur les trottoirs, ils s'envolent quand on approche.
- `lampe_voiture.glb` : phares 3D des véhicules proches, la nuit.

## Ajouter un PNJ (sans toucher au code)
Dépose un fichier `pnj1.glb`, `pnj2.glb`, `pnj3.glb`… (ou `pnj-prenom.glb`) à la **racine du dépôt**. Au lancement suivant, chaque modèle remplace automatiquement un PNJ proche du joueur (il marche avec l'animation `Walk`, reste en `Idle` quand il s'arrête).
- Le modèle doit être un **personnage animé avec squelette** (animations nommées `Idle` et `Walk`). Sinon il est ignoré et un message l'indique.
- Les `.glb` compressés en meshopt fonctionnent (décodeur chargé automatiquement).
- La liste est lue sur le dépôt GitHub (au plus toutes les 10 min) ; rien à régénérer. Les modèles lourds (100 000 triangles) ne sont affichés que près du joueur.

## Pluie
Entièrement en Three.js (aucun fichier externe) : traînées de gouttes et éclaboussures animées côté CPU (centrées sur le joueur), routes mouillées + flaques avec reflets, ciel et ambiance qui s'assombrissent, 3 intensités (bruine, pluie, forte pluie), début et fin progressifs. Le bouton « Météo » (en haut à gauche) permet de tester : Auto → Bruine → Pluie → Forte pluie → Arrêt.

## Cache
Tous les modèles 3D et textures restent sur l'appareil après leur premier chargement. À chaque mise à jour, seuls les fichiers ajoutés ou modifiés sont téléchargés ; un fichier ajouté à la main (ex. un `pnj*.glb`) n'est jamais retiré du cache.

## Mise à jour 3
- PNJ : `pnj3.glb`, `pnj4.glb` (ex-perso3), `pnj5.glb` (ex-perso1) chargés automatiquement, 2 variantes de couleur de vêtements chacun. Les PNJ prennent la place des PNJ en cubes proches du joueur.
- Voiture VIP (`voiture_vip1.glb`) : choix au démarrage (section « Voiture du président ») ou achat à la Concession (−4 M€).
- Bus VIP (`bus4.glb`) : choix « Autocar VIP » au démarrage, et 2 bus4 circulent en ville.
- `voiture_vip2_trafic.glb` remplace 2 voitures du trafic et 4 voitures garées proches du joueur.
- Roues qui tournent / braquent + clignotants (voitures VIP ; clignotants aussi sur le bus).
- Poubelles (`poubelle.glb`) sur les trottoirs ; restaurant 3D (`restaurant.glb`).
- Après avoir ajouté des fichiers : `python3 outils/generer-manifeste.py`.

## Mise à jour 3b
- PNJ : 7 variantes par modèle (vêtements, casquette/bonnet/bucket, cheveux, barbe, tatouages, chaîne, lunettes, teint, chaussures) ; ouvrier en 4 couleurs. Visibles jusqu'à 150 m.
- Voitures VIP : roues (sens corrigé), braquage, clignotants lumineux ; 10 voitures garées VIP 2 jusqu'à 115 m ; `voiture_vip2_trafic.glb` fusionné (peu de draw calls).
- Chemin `Pub/` corrigé (majuscule).

## Mise à jour 4
- Interface façon jeu mobile : carte de mission (haut gauche, `MISSION.set(titre,objectif)`), minimap + bouton téléphone à droite, joystick à gauche.
- Téléphone tenu en main (inclinaison + main), le jeu reste visible derrière.
- Conduite : volant tactile à gauche, pédales frein/accélérateur, compteur de vitesse, sélecteur R/P/D, clignotants gauche/droite, warning, klaxon.
- Stade : `football-stadium.glb` remplace le stade en boîtes et le terrain peint au sol.
