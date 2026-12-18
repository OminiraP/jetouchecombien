// Éléments communs aux pages générées (en-tête, pied de page, gabarit HTML, données structurées).
import { fmt } from "../assets/js/moteur.js";
import { ANNEE } from "../assets/js/taux-2026.js";
import { PARTENAIRES } from "./partenaires.js";

export const SITE = "https://jetouchecombien.fr";
// À changer à chaque mise à jour des taux.
export const DATE_MAJ = "2026-12-18";
export const DATE_MAJ_FR = "18/12/2026";

export const nb = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n));
export const mois = (n) => fmt(n / 12);
export const pct = (x) => `${Math.round(x * 100)} %`;
export const pct1 = (x) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(x * 100)} %`;
export const texteBrut = (s) => s.replace(/\u202f|\u00a0/g, " ");

const entete = `
  <header class="entete">
    <div class="conteneur">
      <a class="logo" href="/">Je touche <strong>combien&nbsp;?</strong></a>
      <span class="badge" title="Taux vérifiés le ${DATE_MAJ_FR} sur urssaf.fr et impots.gouv.fr">Taux ${ANNEE} à jour</span>
    </div>
  </header>`;

const pied = `
  <footer class="pied">
    <div class="conteneur">
      <p><strong>Simulation indicative, ne remplace pas un expert-comptable.</strong> Les résultats sont des estimations fondées sur les taux publiés pour ${ANNEE} et ne constituent pas un conseil fiscal, social ou juridique.</p>
      <p><a href="/">Simulateur</a> · <a href="/tjm/">TJM en net</a> · <a href="/statuts/">Comparer les statuts</a> · <a href="/guides/seuils-cotisations-${ANNEE}/">Seuils et cotisations ${ANNEE}</a> · <a href="/mentions-legales.html">Mentions légales</a> · Taux vérifiés le ${DATE_MAJ_FR}</p>
      <p>Certains liens de ce site peuvent être des liens affiliés : si vous souscrivez via l'un d'eux, le site peut percevoir une commission, sans surcoût pour vous. <a href="/mentions-legales.html#affiliation">En savoir plus</a></p>
    </div>
  </footer>`;

export function page({ titre, description, chemin, jsonld, corps }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titre}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${SITE}${chemin}">
  <meta property="og:title" content="${titre}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${SITE}${chemin}">
  <meta property="og:locale" content="fr_FR">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>€</text></svg>">
  <link rel="stylesheet" href="/assets/css/style.css">
${jsonld.map((j) => `  <script type="application/ld+json">\n${JSON.stringify(j, null, 2)}\n  </script>`).join("\n")}
</head>
<body>${entete}
  <main class="conteneur page-seo">
${corps}
  </main>${pied}
</body>
</html>
`;
}

export function filAriane(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([nom, url], i) => ({ "@type": "ListItem", position: i + 1, name: nom, item: SITE + url })),
  };
}

export function faqJsonLd(faq) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })),
  };
}

/**
 * Emplacement d'affiliation. Tant qu'aucun partenaire n'est renseigné dans scripts/partenaires.js
 * pour cette catégorie, rien n'est affiché (seul un commentaire HTML repère l'emplacement).
 */
export function blocAffiliation(categorie) {
  const c = PARTENAIRES[categorie];
  if (!c || c.offres.length === 0) return `    <!-- emplacement-affiliation: ${categorie} (vide, à remplir dans scripts/partenaires.js) -->`;
  const offres = c.offres.map((o) => `      <div class="encart-partenaire">
        <span class="etiquette-partenaire">Lien partenaire</span>
        <p><strong>${o.nom}</strong>${o.accroche ? ` : ${o.accroche}` : ""}</p>
        <a href="${o.url}" rel="sponsored noopener" target="_blank">Découvrir l'offre</a>
      </div>`).join("\n");
  return `    <aside class="carte affiliation" aria-label="${c.titre}">
      <h2>${c.titre}</h2>
      <p>${c.intro}</p>
${offres}
      <p class="note">Liens partenaires : si vous souscrivez via ces liens, jetouchecombien.fr peut percevoir une commission, sans surcoût pour vous. Les simulations ne dépendent pas de ces partenariats. <a href="/mentions-legales.html#affiliation">En savoir plus</a></p>
    </aside>`;
}
