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
