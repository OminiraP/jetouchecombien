// Régénère toutes les pages SEO et le sitemap.xml.
// Lancer depuis la racine du dépôt : node scripts/generer-site.js
// À relancer après chaque mise à jour des taux (taux-2027.js), du moteur ou des partenaires
// (et changer DATE_MAJ dans scripts/gabarit.js).
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, DATE_MODIFICATION, VERSION, SCRIPT_STATS, jsonLdAccueil } from "./gabarit.js";
import { simulerTout } from "../assets/js/moteur.js";
import { meilleurStatut, manchette, verdict, centPieces, compte, serie, courbe, cote } from "../assets/js/rendu.js";
import { SOURCES } from "../assets/js/taux-2027.js";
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

// Anciennes adresses avec l'année : elles renvoient vers les adresses permanentes.
const REDIRECTIONS = {
  "guides/seuils-cotisations-2026/": "/guides/seuils-cotisations/",
  "guides/acre-2026/": "/guides/acre/",
  "guides/cipav-2026/": "/guides/cipav/",
};

const urls = ["/", ...genererPagesGuides(ecrire), ...genererPagesStatuts(ecrire), ...genererPagesTJM(ecrire)];

for (const [ancienne, nouvelle] of Object.entries(REDIRECTIONS)) {
  ecrire(`${ancienne}index.html`, `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Cette page a changé d'adresse</title>
  <meta http-equiv="refresh" content="0; url=${nouvelle}">
  <link rel="canonical" href="${SITE}${nouvelle}">
</head>
<body><p>Cette page a changé d'adresse : <a href="${nouvelle}">voir la page à jour</a>.</p></body>
</html>
`);
}

ecrire("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${DATE_MODIFICATION}</lastmod></url>`).join("\n")}
</urlset>
`);

// Pages écrites à la main : on met à jour le numéro de version de la feuille de style et du script,
// on remplace (ou ajoute) le script de statistiques juste avant </head>,
// et sur l'accueil on remplace les données structurées par celles de scripts/gabarit.js.
// Accueil : un premier résultat complet et les sources sont écrits dans la page, lisibles sans JavaScript
// (app.js les remplace dès qu'il se charge).
const EX = { mode: "tjm", tjm: 450, jours: 200, ca: 450 * 200, activite: "bnc", charges: 1500, fraisSociete: 2000, parts: 1, couple: false, autresRevenus: 0 };
const ex = simulerTout(EX);
const vue = meilleurStatut(ex);
const exSerie = serie(EX);
const PREMIER_RESULTAT = {
  manchette: manchette(EX, ex, vue),
  verdict: verdict(EX, ex, vue),
  tas: centPieces(ex[vue]),
  compte: compte(ex, vue, vue),
  courbe: courbe(exSerie),
  cote: cote(exSerie),
};
const LISTE_SOURCES = SOURCES.map((s) => `<li><a href="${s.url}" rel="noopener" target="_blank">${s.label}</a></li>`).join("");
const remplir = (html, nom, contenu) => {
  const zone = new RegExp(`<!-- ${nom}:debut -->[\\s\\S]*?<!-- ${nom}:fin -->`);
  if (!zone.test(html)) throw new Error(`Repère « ${nom} » introuvable dans index.html`);
  return html.replace(zone, () => `<!-- ${nom}:debut -->${contenu}<!-- ${nom}:fin -->`);
};
const JSONLD_ACCUEIL = `  <script type="application/ld+json">\n${JSON.stringify(jsonLdAccueil(), null, 2)}\n  </script>`;
for (const fichier of ["index.html", "mentions-legales.html"]) {
  const chemin = join(RACINE, fichier);
  let html = readFileSync(chemin, "utf8");
  if (fichier === "index.html") {
    html = remplir(html, "sources", LISTE_SOURCES);
    for (const [nom, contenu] of Object.entries(PREMIER_RESULTAT)) html = remplir(html, nom, contenu);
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
