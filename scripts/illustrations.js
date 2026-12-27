// L'illustration de chaque page : des pièces comptées à partir des vrais résultats du simulateur
// (elles suivent donc les taux), ou une photo pour les pages sans chiffre à montrer.
import { simulerTout } from "../assets/js/moteur.js";
import { MICRO } from "../assets/js/taux-2026.js";
import { centPieces, pieces, meilleurStatut, NOMS, NOMS_PHRASE, STATUTS, fmt } from "../assets/js/rendu.js";

const BASE = { activite: "bnc", charges: 1500, fraisSociete: 2000, parts: 1, couple: false, autresRevenus: 0 };
const pct1 = (x) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(x * 100)}\u00a0%`;
const figure = (contenu, legende) => `    <figure class="illustration">
      ${contenu}
      <figcaption>${legende}</figcaption>
    </figure>`;
const scene = (html) => `<div class="scene">${html}</div>`;

/** Une page « TJM X € » : cent pièces, avec le statut le plus avantageux à 200 jours. */
function pageTJM(tjm) {
  const r = simulerTout({ ...BASE, ca: tjm * 200 });
  const k = meilleurStatut(r);
  return figure(scene(centPieces(r[k])), `Ce que deviennent 100 € facturés à ${fmt(tjm)} par jour, en ${NOMS_PHRASE[k]} : une pièce vaut 1 €.`);
}

/** Comparatifs : une rangée de cent pièces par statut. */
function rangees(ca, statuts) {
  const r = simulerTout({ ...BASE, ca });
  return figure(statuts.map((k) => `<div class="rangee"><h3>${NOMS[k]}</h3>${scene(centPieces(r[k]))}</div>`).join("\n      "),
    `Ce que deviennent 100 € facturés, pour ${fmt(ca)} de chiffre d'affaires par an : une pièce vaut 1 €.`);
}

function sommaireTJM() {
  const groupes = [200, 400, 600, 800, 1000].map((tjm) => {
    const r = simulerTout({ ...BASE, ca: tjm * 200 });
    const net = r[meilleurStatut(r)].net / 12;
    return { metal: "or", n: Math.round(net / 500), titre: `${fmt(net)}`, texte: `à ${fmt(tjm)}` };
  });
  return figure(scene(pieces(groupes, { petit: true, alt: "Net par mois selon le tarif par jour :", max: 12 })), "Net par mois selon le tarif par jour, avec le statut le plus avantageux : une pièce vaut 500 €.");
}

function deuxTas(a, b, legende) {
  return figure(scene(pieces([a, b].map(([taux, texte]) => ({ metal: "argent", n: Math.round(taux * 100), titre: pct1(taux), texte })), { max: 9 })), legende);
}

function seuils() {
  const a = MICRO.activites;
  const s = [[MICRO.franchiseTVA.services, "franchise de TVA"], [a.bicServices.plafondCA, "micro, services"], [a.bicVente.plafondCA, "micro, vente"]];
  return figure(scene(pieces(s.map(([v, texte]) => ({ metal: "or", n: Math.round(v / 10000), titre: fmt(v), texte })), { petit: true, max: 10 })),
    "Les trois seuils de chiffre d'affaires à retenir : une pièce vaut environ 10 000 €.");
}

const photo = (nom, alt, legende) => figure(`<img src="/assets/pieces/guide-${nom}.webp" width="1800" height="354" alt="${alt}">`, legende);

export function illustration(chemin) {
  const tjm = chemin.match(/^\/tjm\/(\d+)-/);
  const bnc = MICRO.activites.bnc.cotis;
  if (tjm) return pageTJM(+tjm[1]);
  if (chemin === "/tjm/") return sommaireTJM();
  if (chemin === "/statuts/") return rangees(80000, STATUTS);
  if (chemin === "/statuts/micro-entreprise-ou-eurl/") return rangees(50000, ["micro", "eurl"]);
  if (chemin === "/statuts/micro-entreprise-ou-sasu/") return rangees(50000, ["micro", "sasu"]);
  if (chemin === "/statuts/eurl-ou-sasu/") return rangees(120000, ["eurl", "sasu"]);
  if (chemin.startsWith("/guides/seuils")) return seuils();
  // ACRE : 75 % du taux normal pour une activité démarrée à partir du 1er juillet 2026 (voir le guide).
  if (chemin.startsWith("/guides/acre")) return deuxTas([bnc, "sans l'ACRE"], [bnc * 0.75, "avec l'ACRE"], "Cotisations pour 100 € encaissés en micro-entreprise, profession libérale non réglementée : une pièce vaut 1 €.");
  if (chemin.startsWith("/guides/cipav")) return deuxTas([bnc, "à la SSI"], [MICRO.activites.cipav.cotis, "à la Cipav"], "Cotisations pour 100 € encaissés en micro-entreprise : une pièce vaut 1 €.");
  if (chemin.startsWith("/guides/passer")) return photo("passer", "Quelques pièces posées l'une après l'autre, puis quatre hautes piles", "De la petite pile du début aux grandes : le moment où la micro-entreprise devient trop étroite.");
  if (chemin.startsWith("/guides/calculer")) {
    const r = simulerTout({ ...BASE, ca: 80000 });
    const p = r[meilleurStatut(r)];
    const n = Math.round((p.net / p.ca) * 20);
    return figure(scene(pieces([{ metal: "or", n, titre: `${n} jours`, texte: "pour vous" }, { metal: "sombre", n: 20 - n, titre: `${20 - n} jours`, texte: "pour les charges et l'impôt" }], { max: 9 })),
      "Sur vingt jours facturés à 400 €, ceux qui vous reviennent et ceux qui paient les cotisations, les impôts et les frais.");
  }
  if (chemin === "/guides/") return photo("vrac", "Des pièces dorées, argentées, cuivrées et sombres étalées sur une table", "Ce qui reste, ce qui part en cotisations, en impôts et en frais : nos guides font le tri.");
  return "";
}
