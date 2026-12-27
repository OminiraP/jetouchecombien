# Images de pièces

Les images de `assets/pieces/` sont des rendus Blender (module Python `bpy`), faits une fois pour toutes. Il n'y a pas besoin de les refaire quand les taux changent.

1. `python 1-colonnes.py 64` : une image par colonne de 1 à 10 pièces et par métal, plus les ombres (dossier `spr/`).
2. `python 2-colonnes-webp.py <dossier>` : recadrage, fond des ombres aligné sur la couleur du site, export WebP.
3. `python 3-photos-guides.py g_passer.png passer 48 1800` (ou `vrac`) : les deux photos des guides.
4. `python 4-photos-guides-webp.py` : même traitement pour ces photos (fond aligné sur `--fond`, éclairci de 2,5 % pour le mélange « darken »).

L'assemblage des colonnes en tas se fait dans `assets/js/rendu.js` (fonction `pieces`).
