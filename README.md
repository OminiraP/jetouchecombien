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

## Liens affiliés

Obligations (Code de la consommation, art. L121-1 et L111-7 ; consignes Google) :
- chaque lien affilié est signalé visiblement (« Lien partenaire ») ;
- attribut `rel="sponsored noopener"` sur le lien ;
- les calculs du simulateur ne dépendent jamais des partenaires.

Modèle d'encart :

```html
<aside class="encart-partenaire">
  <span class="etiquette-partenaire">Lien partenaire</span>
  <p><strong>Nom du service</strong> : une phrase utile et honnête.</p>
  <a href="LIEN_AFFILIE_REEL" rel="sponsored noopener" target="_blank">Découvrir l'offre</a>
</aside>
```

La rubrique « Liens affiliés et rémunération » des mentions légales (`/mentions-legales.html#affiliation`) explique le fonctionnement au visiteur.
