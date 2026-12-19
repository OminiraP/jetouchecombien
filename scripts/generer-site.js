// Régénère toutes les pages SEO et le sitemap.xml.
// Lancer depuis la racine du dépôt : node scripts/generer-site.js
// À relancer après chaque mise à jour des taux (taux-2026.js), du moteur ou des partenaires
// (et changer DATE_MAJ dans scripts/gabarit.js).
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, DATE_MAJ, VERSION, SCRIPT_STATS, jsonLdAccueil } from "./gabarit.js";
import { genererPagesTJM } from "./generer-pages-tjm.js";
import { genererPagesStatuts } from "./generer-pages-statuts.js";
import { genererPagesGuides } from "./generer-pages-guides.js";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");

function ecrire(chemin, contenu) {
  const fichier = join(RACINE, chemin);
  mkdirSync(dirname(fichier), { recursive: true });
  writeFileSync(fichier, contenu);
}

for (const dossier of ["tjm", "statuts", "guides"]) rmSync(join(RACINE, dossier), { recursive: true, force: true });

const urls = ["/", ...genererPagesGuides(ecrire), ...genererPagesStatuts(ecrire), ...genererPagesTJM(ecrire)];

ecrire("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${DATE_MAJ}</lastmod></url>`).join("\n")}
</urlset>
`);

// Pages écrites à la main : on met à jour le numéro de version de la feuille de style et du script,
// on remplace (ou ajoute) le script de statistiques juste avant </head>,
// et sur l'accueil on remplace les données structurées par celles de scripts/gabarit.js.
const JSONLD_ACCUEIL = `  <script type="application/ld+json">\n${JSON.stringify(jsonLdAccueil(), null, 2)}\n  </script>`;
for (const fichier of ["index.html", "mentions-legales.html"]) {
  const chemin = join(RACINE, fichier);
  let html = readFileSync(chemin, "utf8");
  if (fichier === "index.html") {
    html = html.replace(/\n?[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
    html = html.replace(/(\n[ \t]*<script data-goatcounter=)|(\n<\/head>)/, (m) => `\n${JSONLD_ACCUEIL}${m}`);
  }
  html = html
    .replace(/\n?[ \t]*<script data-goatcounter=[^>]*><\/script>/g, "")
    .replace("</head>", `  ${SCRIPT_STATS}\n</head>`)
    .replace(/\/assets\/css\/style\.css(\?v=\w+)?"/g, `/assets/css/style.css?v=${VERSION}"`)
    .replace(/\/assets\/js\/app\.js(\?v=\w+)?"/g, `/assets/js/app.js?v=${VERSION}"`);
  writeFileSync(chemin, html);
}

console.log(`Version des fichiers CSS/JS : ${VERSION}`);
console.log(`${urls.length - 1} pages générées, sitemap de ${urls.length} URL.`);
