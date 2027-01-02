// Éléments communs aux pages générées (en-tête, pied de page, gabarit HTML, données structurées).
import { fmt } from "../assets/js/moteur.js";
import { ANNEE } from "../assets/js/taux-2027.js";
import { PARTENAIRES } from "./partenaires.js";
import { illustration } from "./illustrations.js";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

// Numéro de version des fichiers CSS et JS, ajouté à leur adresse (?v=…).
// Il change dès que l'un de ces fichiers change : les navigateurs ne peuvent plus garder
// une ancienne feuille de style en cache avec une nouvelle page (sinon la mise en page casse).
const FICHIERS_VERSIONNES = ["css/style.css", "js/app.js", "js/moteur.js", "js/rendu.js", "js/taux-2027.js"];
export const VERSION = createHash("sha1")
  .update(FICHIERS_VERSIONNES.map((f) => readFileSync(new URL(`../assets/${f}`, import.meta.url))).join("\n"))
  .digest("hex")
  .slice(0, 8);

export const SITE = "https://jetouchecombien.fr";

// Statistiques de visite GoatCounter : sans cookie, données agrégées, hébergées dans l'UE.
// Tableau de bord : https://jetouchecombien1.goatcounter.com
export const SCRIPT_STATS = `<script data-goatcounter="https://jetouchecombien1.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`;
// À changer à chaque mise à jour des taux.
export const DATE_MAJ = "2027-01-02";
export const DATE_MAJ_FR = "02/01/2027";
// Dernière modification des pages (sitemap et données structurées), même sans nouvelle vérification des taux.
export const DATE_MODIFICATION = "2027-01-02";
// Date de première mise en ligne des pages (données structurées « datePublished »).
export const DATE_PUBLICATION = "2026-12-18";

export const nb = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n));
export const mois = (n) => fmt(n / 12);
export const pct = (x) => `${Math.round(x * 100)} %`;
export const pct1 = (x) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(x * 100)} %`;
export const texteBrut = (s) => s.replace(/\u202f|\u00a0/g, " ");

// Icône de l'avertissement « simulation indicative »
export const ICONE_ATTENTION = `<svg class="icone" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 2.5 18.5 17h-17z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 8v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1.1" fill="currentColor"/></svg>`;

const LIENS_NAV = [
  ["/", "Simulateur"],
  ["/tjm/", "TJM en net"],
  ["/statuts/", "Comparer les statuts"],
  ["/guides/", "Guides"],
];

const estCourant = (chemin, url) => (url === "/" ? chemin === "/" : chemin.startsWith(url));

/** En-tête de journal : le nom du site centré, puis les rubriques entre deux filets. Pas de logo. */
export function entete(chemin = "") {
  const liens = LIENS_NAV.map(([url, nom]) => `<li><a href="${url}"${estCourant(chemin, url) ? ' aria-current="page"' : ""}>${nom}</a></li>`).join("");
  return `
  <a class="evitement" href="#contenu">Aller au contenu</a>
  <header class="entete conteneur">
    <a class="marque" href="/">Je touche combien&nbsp;?</a>
    <nav class="nav" aria-label="Navigation principale"><ul>${liens}</ul></nav>
  </header>`;
}

export const pied = `
  <footer class="pied">
    <div class="conteneur">
      <p><strong>Simulation indicative, ne remplace pas un expert-comptable.</strong> Les résultats sont des estimations fondées sur les taux publiés pour ${ANNEE} et ne constituent pas un conseil fiscal, social ou juridique. Taux vérifiés le ${DATE_MAJ_FR} à partir de service-public.fr et de la loi de finances 2027.</p>
      <ul>
        <li><a href="/">Simulateur</a></li>
        <li><a href="/tjm/">TJM en net</a></li>
        <li><a href="/statuts/">Comparer les statuts</a></li>
        <li><a href="/guides/">Guides</a></li>
        <li><a href="/guides/seuils-cotisations/">Seuils et cotisations ${ANNEE}</a></li>
        <li><a href="/mentions-legales.html">Mentions légales</a></li>
      </ul>
      <p>Certains liens de ce site peuvent être des liens affiliés : si vous souscrivez via l'un d'eux, le site peut percevoir une commission, sans surcoût pour vous. <a href="/mentions-legales.html#affiliation">En savoir plus</a></p>
    </div>
  </footer>`;

// ——— Données structurées (JSON-LD, schema.org) ———
// Aucune donnée personnelle : le site est présenté comme une « Organization » sous son seul nom.
export const NOM_SITE = "Je touche combien ?";
const DESCRIPTION_SITE = "Simulateur gratuit de revenu net pour freelances : micro-entreprise, EURL et SASU.";
const ID_ORGANISATION = `${SITE}/#organisation`;
const ID_SITE_WEB = `${SITE}/#site`;

const organisation = () => ({
  "@type": "Organization",
  "@id": ID_ORGANISATION,
  name: NOM_SITE,
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: `${SITE}/assets/icone-512.png`, width: 512, height: 512 },
});

/** Données structurées de la page d'accueil : le site, son éditeur et le simulateur. */
export function jsonLdAccueil() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organisation(),
      {
        "@type": "WebSite",
        "@id": ID_SITE_WEB,
        name: NOM_SITE,
        alternateName: "jetouchecombien.fr",
        url: `${SITE}/`,
        description: DESCRIPTION_SITE,
        inLanguage: "fr-FR",
        publisher: { "@id": ID_ORGANISATION },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE}/#simulateur`,
        name: `${NOM_SITE} Simulateur de revenu net freelance ${ANNEE}`,
        url: `${SITE}/`,
        description: `${DESCRIPTION_SITE} Calcul à partir du TJM ou du chiffre d'affaires, avec les taux ${ANNEE}. Simulation indicative, ne remplace pas un expert-comptable.`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Tous (navigateur web)",
        browserRequirements: "Nécessite JavaScript",
        inLanguage: "fr-FR",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        featureList: [
          "Revenu net à partir du TJM ou du chiffre d'affaires",
          "Comparaison micro-entreprise, EURL et SASU",
          `Taux de cotisations et barème de l'impôt ${ANNEE}`,
        ],
        dateModified: DATE_MODIFICATION,
        isPartOf: { "@id": ID_SITE_WEB },
        publisher: { "@id": ID_ORGANISATION },
      },
    ],
  };
}

/**
 * Nœud décrivant la page elle-même : « Article » pour les guides et comparatifs,
 * « CollectionPage » pour les sommaires, « WebPage » sinon.
 */
function jsonLdPage({ type, titre, description, chemin }) {
  const url = `${SITE}${chemin}`;
  const base = {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#page`,
    url,
    name: titre,
    description,
    inLanguage: "fr-FR",
    isPartOf: { "@type": "WebSite", "@id": ID_SITE_WEB, name: NOM_SITE, url: `${SITE}/` },
    datePublished: DATE_PUBLICATION,
    dateModified: DATE_MODIFICATION,
  };
  if (type !== "Article") return base;
  return {
    ...base,
    headline: titre.length > 110 ? `${titre.slice(0, 109).trimEnd()}…` : titre,
    mainEntityOfPage: url,
    image: `${SITE}/assets/icone-512.png`,
    author: organisation(),
    publisher: organisation(),
  };
}

export function page({ titre, description, chemin, jsonld, corps, type = "WebPage" }) {
  // Espaces insécables avant la ponctuation double et les symboles, pour ne pas commencer une ligne par « : » ou « € ».
  corps = corps.replace(/>([^<]+)/g, (_, texte) => `>${texte.replace(/ (?=[:;?!»€%])/g, "\u00a0").replace(/« /g, "«\u00a0")}`);
  // L'illustration de la page se place juste après l'introduction.
  corps = corps.replace("</section>", () => `</section>\n${illustration(chemin)}`);
  jsonld = [jsonLdPage({ type, titre, description, chemin }), ...jsonld];
  // Les polices du site n'ont pas l'espace fine insécable (U+202F) : on utilise l'espace insécable classique.
  return (`<!DOCTYPE html>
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
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/assets/favicon-96.png" sizes="96x96" type="image/png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" href="/assets/fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/style.css?v=${VERSION}">
${jsonld.map((j) => `  <script type="application/ld+json">\n${JSON.stringify(j, null, 2)}\n  </script>`).join("\n")}
  ${SCRIPT_STATS}
</head>
<body>${entete(chemin)}
  <main class="conteneur page-seo" id="contenu">
${corps}
  </main>${pied}
</body>
</html>
`).replace(/\u202f/g, "\u00a0");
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
      <div class="encarts">
${offres}
      </div>
      <p class="note">Liens partenaires : si vous souscrivez via ces liens, jetouchecombien.fr peut percevoir une commission, sans surcoût pour vous. Les simulations ne dépendent pas de ces partenariats. <a href="/mentions-legales.html#affiliation">En savoir plus</a></p>
    </aside>`;
}
