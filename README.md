# jetouchecombien.fr

Simulateur gratuit de revenu net pour freelances (micro-entreprise, EURL, SASU). Site statique, sans dépendance.

- `index.html` : la page du simulateur
- `assets/js/taux-2026.js` : tous les taux et barèmes (à mettre à jour chaque année)
- `assets/js/moteur.js` : les calculs
- `assets/js/app.js` : l'interface
- `tests/` : tests des calculs (`node --test`)

Simulation indicative, ne remplace pas un expert-comptable.

## Pages SEO

Les pages suivantes et `sitemap.xml` sont générées à partir du moteur de calcul :

- `tjm/` : pages « TJM X € en net » (`scripts/generer-pages-tjm.js`)
- `statuts/` : comparatifs micro / EURL / SASU, et `guides/` : seuils et cotisations (`scripts/generer-pages-statuts.js`)
- `scripts/gabarit.js` : en-tête, pied de page et date de mise à jour (`DATE_MAJ`)
- `scripts/partenaires.js` : liens d'affiliation (vides par défaut ; rien ne s'affiche tant qu'aucun lien n'est renseigné)

Après chaque mise à jour des taux ou des partenaires, changer `DATE_MAJ` dans `scripts/gabarit.js` puis relancer : `node scripts/generer-site.js`.
