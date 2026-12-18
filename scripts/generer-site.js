// Régénère toutes les pages SEO et le sitemap.xml.
// Lancer depuis la racine du dépôt : node scripts/generer-site.js
// À relancer après chaque mise à jour des taux (taux-2026.js), du moteur ou des partenaires
// (et changer DATE_MAJ dans scripts/gabarit.js).
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, DATE_MAJ } from "./gabarit.js";
import { genererPagesTJM } from "./generer-pages-tjm.js";
import { genererPagesStatuts } from "./generer-pages-statuts.js";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");

function ecrire(chemin, contenu) {
  const fichier = join(RACINE, chemin);
  mkdirSync(dirname(fichier), { recursive: true });
  writeFileSync(fichier, contenu);
}

for (const dossier of ["tjm", "statuts", "guides"]) rmSync(join(RACINE, dossier), { recursive: true, force: true });

const urls = ["/", ...genererPagesStatuts(ecrire), ...genererPagesTJM(ecrire)];

ecrire("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${DATE_MAJ}</lastmod></url>`).join("\n")}
</urlset>
`);

console.log(`${urls.length - 1} pages générées, sitemap de ${urls.length} URL.`);
