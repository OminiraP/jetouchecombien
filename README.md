# jetouchecombien.fr

Simulateur gratuit de revenu net pour freelances (micro-entreprise, EURL, SASU). Site statique, sans dépendance.

- `index.html` : la page du simulateur
- `assets/js/taux-2027.js` : tous les taux et barèmes de l'année en cours
- `assets/js/taux-2026.js` : taux de l'année précédente, gardés pour comparaison (plus utilisés par le site)
- `assets/js/moteur.js` : les calculs
- `assets/js/app.js` : l'interface
- `tests/` : tests des calculs (`node --test`)

Simulation indicative, ne remplace pas un expert-comptable.

## Pages SEO

Les pages suivantes et `sitemap.xml` sont générées à partir du moteur de calcul :

- `tjm/` : pages « TJM X € en net » (`scripts/generer-pages-tjm.js`)
- `scripts/contenus-tjm.js` : le sujet propre à chaque page TJM (semaine de quatre jours, couple, enfants…). La génération s'arrête si un texte ne correspond plus aux calculs après une mise à jour des taux : réécrire alors ce texte
- `statuts/` : comparatifs micro / EURL / SASU, et `guides/` : seuils et cotisations (`scripts/generer-pages-statuts.js`)
- `scripts/gabarit.js` : en-tête, pied de page et date de mise à jour (`DATE_MAJ`)
- `scripts/partenaires.js` : liens d'affiliation (vides par défaut ; rien ne s'affiche tant qu'aucun lien n'est renseigné)

Après chaque mise à jour des taux ou des partenaires, changer `DATE_MAJ` dans `scripts/gabarit.js` puis relancer : `node scripts/generer-site.js`.

Les guides ont des adresses sans année (`/guides/seuils-cotisations/`, `/guides/acre/`, `/guides/cipav/`). Les anciennes adresses en `-2026` redirigent vers elles (`REDIRECTIONS` dans `scripts/generer-site.js`).

## Données structurées (JSON-LD)

Chaque page contient des données structurées schema.org, générées par `scripts/gabarit.js` :

- accueil : `Organization` + `WebSite` + `WebApplication` (fonction `jsonLdAccueil`, recopiée dans `index.html` par `node scripts/generer-site.js`) ;
- guides et comparatifs : `Article` ; sommaires (`/guides/`, `/statuts/`, `/tjm/`) : `CollectionPage` ; pages TJM : `WebPage` (option `type` de `page()`) ;
- partout : fil d'Ariane (`BreadcrumbList`) et, quand la page a une FAQ, `FAQPage`.

Aucune donnée personnelle : l'éditeur est présenté sous le seul nom du site. Vérification : https://search.google.com/test/rich-results

## Liens affiliés

Obligations (Code de la consommation, art. L121-1 et L111-7 ; consignes Google) :
- chaque lien affilié est signalé visiblement (« Lien partenaire ») ;
- attribut `rel="sponsored noopener"` sur le lien ;
- les calculs du simulateur ne dépendent jamais des partenaires.

Sur les pages générées, les encarts sont produits automatiquement à partir de `scripts/partenaires.js`. Modèle d'encart pour les pages écrites à la main :

```html
<aside class="encart-partenaire">
  <span class="etiquette-partenaire">Lien partenaire</span>
  <p><strong>Nom du service</strong> : une phrase utile et honnête.</p>
  <a href="LIEN_AFFILIE_REEL" rel="sponsored noopener" target="_blank">Découvrir l'offre</a>
</aside>
```

La rubrique « Liens affiliés et rémunération » des mentions légales (`/mentions-legales.html#affiliation`) explique le fonctionnement au visiteur.

## Design

- Direction « pages saumon » : un journal économique, et des piles de pièces pour montrer le partage de 100 €. Affichage des résultats dans `assets/js/rendu.js` (partagé par le simulateur et les pages générées), illustration de chaque page dans `scripts/illustrations.js`, rendu des images dans `scripts/pieces/`.
- Couleurs et polices : jetons en tête de `assets/css/style.css`.
- Polices auto-hébergées dans `assets/fonts/` (Source Serif 4 et Libre Franklin, licence OFL : voir `assets/fonts/OFL.txt`).
- En-tête et pied de page des pages générées : `scripts/gabarit.js`, puis `node scripts/generer-site.js`.
