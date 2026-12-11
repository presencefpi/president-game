# president-game

Jeu 3D de président de club (three.js r128), jouable sur téléphone.

## Cache et hors connexion
- `sw.js` garde sur l'appareil les modèles 3D, textures, images et pages après le 1er chargement : le jeu marche ensuite hors connexion.
- `asset-manifest.json` contient une empreinte par fichier. Quand un fichier change, seul celui-là est retéléchargé. La vérification se fait au plus toutes les 6 h.
- **Après chaque modification de fichiers, relancer :** `python3 outils/generer-manifeste.py` puis publier avec le reste (sinon les joueurs gardent l'ancienne version des fichiers modifiés).

## Ressources ajoutées
- `eclairage_public.glb` : lampadaires (textures réduites à 1024 px pour mobile).
- `lumiere_naturelle.jpg` : version légère (69 Ko) de `lumière_naturelle_.exr` (24 Mo), utilisée comme lumière d'environnement. L'EXR d'origine n'est pas à mettre dans le dépôt.
- `chien1.glb`, `chien2.glb` : chiens (le tien + ceux de PNJ et d'habitants), chargés seulement quand ils sont près de toi.
- `pigeon.glb` : pigeons sur les trottoirs, ils s'envolent quand on approche.
- `lampe_voiture.glb` : phares 3D des véhicules proches, la nuit.
