# jetouchecombien.fr

Simulateur gratuit de revenu net pour freelances (micro-entreprise, EURL, SASU). Site statique, sans dépendance.

- `index.html` : la page du simulateur
- `assets/js/taux-2026.js` : tous les taux et barèmes (à mettre à jour chaque année)
- `assets/js/moteur.js` : les calculs
- `assets/js/app.js` : l'interface
- `tests/` : tests des calculs (`node --test`)

Simulation indicative, ne remplace pas un expert-comptable.

## Pages SEO « TJM X € en net »

Les pages `tjm/` et `sitemap.xml` sont générées par `scripts/generer-pages-tjm.js` à partir du moteur de calcul.
Après chaque mise à jour des taux, relancer : `node scripts/generer-pages-tjm.js` (et changer `DATE_MAJ` dans le script).
