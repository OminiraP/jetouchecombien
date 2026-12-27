// Tout ce qui s'affiche à partir d'un calcul : la manchette, les pièces, la courbe, les tableaux.
// Utilisé par le simulateur (app.js) et par les scripts qui génèrent les pages (scripts/).
import { simulerTout, fmt as fmtMoteur } from "./moteur.js";

// Les polices du site n'ont pas l'espace fine insécable (U+202F) : on utilise l'espace insécable classique.
export const fmt = (n) => fmtMoteur(n).replace(/\u202f/g, "\u00a0");

export const STATUTS = ["micro", "eurl", "sasu"];
export const NOMS = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
export const NOMS_PHRASE = { micro: "micro-entreprise", eurl: "EURL", sasu: "SASU" };
const ARTICLES = { micro: "la ", eurl: "l’", sasu: "la " };
const PFU = 0.314;

/** Statut accessible qui laisse le plus de revenu net. */
export const meilleurStatut = (res) =>
  STATUTS.filter((k) => res[k].eligible).reduce((a, b) => (res[b].net > res[a].net ? b : a));

/** Découpe le CA en parts (net, cotisations, impôts, frais) : leur somme redonne le CA. */
export function parts(r) {
  const net = Math.max(0, r.net);
  const cotis = Math.max(0, r.cotisations);
  const impot = Math.max(0, r.impot);
  const is = Math.max(0, r.is || 0);
  const frais = Math.max(0, r.ca - net - cotis - impot - is);
  return { net, cotis, impot, is, frais };
}

/** Les mêmes parts ramenées à 100 pièces [net, cotisations, impôts, frais], total toujours égal à 100. */
export function cent(r) {
  const p = parts(r);
  const v = [p.net, p.cotis, p.impot + p.is, p.frais];
  const total = v.reduce((a, b) => a + b, 0);
  if (total <= 0) return [0, 0, 0, 0];
  const exact = v.map((x) => (x / total) * 100);
  const n = exact.map(Math.floor);
  const manque = 100 - n.reduce((a, b) => a + b, 0);
  exact.map((x, i) => [x - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, manque).forEach(([, i]) => { n[i] += 1; });
  return n;
}

// ---------- Les pièces ----------
// Chaque colonne (1 à 10 pièces) est une image détourée, plus son ombre : on peut ainsi montrer
// n'importe quel nombre de pièces. Rendu des images : scripts/pieces/.

const VARIANTES = { or: ["", "b", "c"], argent: ["", "b"], cuivre: ["", "b"], sombre: [""] };
const LARGEUR_COLONNE = 1.09;
const ECART = 0.6;

function colonne(metal, n, rang) {
  const v = VARIANTES[metal];
  const nom = rang === 0 || (metal === "sombre" && n === 10)
    ? `${metal}-${n}-tete`
    : `${metal}-${n}-suite${n === 10 ? v[(rang - 1) % v.length] : ""}`;
  return `<span class="colonne"><img class="ombre" src="/assets/pieces/ombre-${n}.webp" width="372" height="240" alt="" decoding="sync"><img class="pile" src="/assets/pieces/${nom}.webp" width="126" height="190" alt="" decoding="sync"></span>`;
}

const nbColonnes = (n) => Math.ceil(n / 10);
const largeur = (groupes) => groupes.reduce((a, g) => a + nbColonnes(g.n) * LARGEUR_COLONNE, 0) + (groupes.length - 1) * ECART + 0.6;

/**
 * Photo de pièces : une suite de groupes { metal, n, titre, texte }.
 * Sur téléphone, le premier groupe prend toute la ligne quand « coupe » est vrai.
 */
export function pieces(groupes, { alt = "", coupe = false, petit = false, max = 0 } = {}) {
  const g = groupes.filter((x) => x.n > 0);
  if (!g.length) return "";
  const n = Math.max(largeur(g), max);
  const m = Math.max(coupe && g.length > 1 ? Math.max(largeur([g[0]]), largeur(g.slice(1)) + 0.6)
    // petites étiquettes : une colonne seule garde la place d'écrire son montant
    : petit ? g.reduce((a, x) => a + Math.max(nbColonnes(x.n) * LARGEUR_COLONNE, 1.95), 0.5 + (g.length - 1) * ECART) : n, 5.5);
  return `<div class="tas${coupe ? " tas-coupe" : ""}${petit ? " tas-petit" : ""}" style="--n:${n.toFixed(2)};--m:${m.toFixed(2)}">${alt ? `<p class="visuellement-cache">${alt}</p>` : ""}${g.map((x) => {
    const cols = Array.from({ length: nbColonnes(x.n) }, (_, i) => colonne(x.metal, Math.min(10, x.n - i * 10), i)).join("");
    return `<div class="groupe"><div class="colonnes" aria-hidden="true">${cols}</div><p><b>${x.titre}</b> ${x.texte}</p></div>`;
  }).join("")}</div>`;
}

/** Cent pièces pour 100 € facturés. */
export function centPieces(r) {
  const c = cent(r);
  const g = [["or", "pour vous"], ["argent", "cotisations"], ["cuivre", "impôts"], ["sombre", "frais"]]
    .map(([metal, texte], i) => ({ metal, n: c[i], titre: `${c[i]}\u00a0€`, texte }));
  return pieces(g, { alt: "Sur 100 € facturés :", coupe: true, max: 12 });
}

// ---------- La manchette et le verdict ----------

/** e : entrée du simulateur, avec e.mode ("tjm" ou "ca") et e.tjm, e.jours. */
export function manchette(e, res, vue) {
  const debut = e.mode === "tjm" ? `À ${fmt(e.tjm)} par jour` : `Avec ${fmt(e.ca)} facturés par an`;
  return `${debut}, il vous reste <span>${fmt(res[vue].net / 12)} par mois</span>`;
}

export function verdict(e, res, meilleur) {
  const autres = STATUTS.filter((k) => k !== meilleur && res[k].eligible);
  const second = autres.reduce((a, b) => (a && res[a].net >= res[b].net ? a : b), null);
  const ecart = second ? (res[meilleur].net - res[second].net) / 12 : 0;
  const source = e.mode === "tjm"
    ? `À ${fmt(e.tjm)} par jour pendant ${Math.round(e.jours)} jours (${fmt(e.ca)} HT par an)`
    : `Avec ${fmt(e.ca)} HT de chiffre d’affaires par an`;
  if (!second || ecart < 1) return `${source}, ${ARTICLES[meilleur]}<strong>${NOMS_PHRASE[meilleur]}</strong> vous laisse le plus.`;
  const presque = ecart < 50 ? " C’est presque égal : regardez aussi la protection sociale et les formalités." : "";
  return `${source}, ${ARTICLES[meilleur]}<strong>${NOMS_PHRASE[meilleur]}</strong> vous laisse le plus, soit ${fmt(ecart)} de plus par mois qu’avec ${ARTICLES[second]}${NOMS_PHRASE[second]}.${presque}`;
}

// ---------- Le compte des trois statuts ----------

export function compte(res, vue, meilleur, vl = false) {
  const p = Object.fromEntries(STATUTS.map((k) => [k, parts(res[k])]));
  const visible = (k) => res[k].eligible || k === vue;
  const classe = (k) => ` class="${k === vue ? "choisi" : ""}${res[k].eligible ? "" : " hors"}"`;
  const note = (k) => (k === meilleur ? "le plus avantageux" : res[k].eligible ? "" : "hors plafond");
  const moins = (n) => (n > 0.5 ? `−${fmt(n)}` : "0\u00a0€");
  const ligne = (label, f, cl = "") =>
    `<tr${cl ? ` class="${cl}"` : ""}><th scope="row">${label}</th>${STATUTS.map((k) => `<td${classe(k)}>${visible(k) ? f(k) : "–"}</td>`).join("")}</tr>`;
  return `<table class="tableau compte"><thead><tr><th scope="col">Par an</th>${STATUTS.map((k) => `<th scope="col"${classe(k)}>${k === "micro" ? "Micro" : NOMS[k]}<small>${note(k)}</small></th>`).join("")}</tr></thead><tbody>
${ligne("Chiffre d’affaires HT", (k) => fmt(res[k].ca))}
${ligne("Frais", (k) => moins(p[k].frais))}
${ligne("Cotisations sociales", (k) => moins(p[k].cotis))}
${STATUTS.some((k) => p[k].is > 0.5) ? ligne("Impôt sur les sociétés", (k) => (k === "micro" ? "–" : moins(p[k].is))) : ""}
${ligne(vl ? "Impôt sur le revenu (micro : versement libératoire)" : "Impôt sur le revenu", (k) => moins(p[k].impot))}
${ligne("Il vous reste par an", (k) => fmt(res[k].net), "somme")}
${ligne("Il vous reste par mois", (k) => fmt(res[k].net / 12), "somme forte")}
${ligne("Sur 100\u00a0€ facturés", (k) => `${cent(res[k])[0]}\u00a0€`)}
</tbody></table>`;
}

export function detailStatut(cle, r) {
  const lignes = r.detail.filter(([, v]) => v > 0.5).map(([label, v]) => `<tr><th scope="row">${label}</th><td>${fmt(v)}</td></tr>`).join("");
  return `<summary>Voir le calcul détaillé en ${NOMS_PHRASE[cle]}</summary>
<table class="tableau"><tbody><tr><th scope="row">Chiffre d’affaires</th><td>${fmt(r.ca)}</td></tr>${r.charges > 0 ? `<tr><th scope="row">Frais professionnels</th><td>${fmt(r.charges)}</td></tr>` : ""}${lignes}<tr class="somme"><th scope="row">Net avant impôt sur le revenu</th><td>${fmt(r.netAvantImpot)}</td></tr><tr class="somme"><th scope="row">Net après impôt</th><td>${fmt(r.net)}</td></tr></tbody></table>${cle === "sasu" ? `<p class="note">Dont salaire net ${fmt(r.remuneration)} et dividendes nets ${fmt(r.dividendes * (1 - PFU))} par an.</p>` : ""}`;
}

// ---------- La courbe et la cote ----------

/** Résultats pour toute l'échelle des tarifs (ou des chiffres d'affaires), avec la situation saisie. */
export function serie(e) {
  const tjm = e.mode === "tjm";
  const valeur = tjm ? e.tjm : e.ca;
  const [min, max0, pas] = tjm ? [200, 1000, 50] : [40000, 200000, 10000];
  const max = Math.min(Math.max(max0, Math.ceil(valeur / (pas * 4)) * pas * 4), max0 * 5);
  const nPas = Math.min(16, (max - min) / pas);
  const xs = new Set(Array.from({ length: nPas + 1 }, (_, i) => min + ((max - min) / nPas) * i));
  const repere = valeur >= min && valeur <= max;
  if (repere) xs.add(valeur);
  const cote = (tjm ? [200, 300, 400, 450, 500, 600, 700, 800, 900, 1000] : [40000, 60000, 80000, 100000, 120000, 140000, 160000, 180000, 200000])
    .concat(repere || valeur > 0 ? [valeur] : []);
  const cache = new Map();
  const point = (x) => {
    if (!cache.has(x)) {
      const res = simulerTout({ ...e, ca: tjm ? x * e.jours : x });
      cache.set(x, { x, res, meilleur: meilleurStatut(res) });
    }
    return cache.get(x);
  };
  return {
    tjm, valeur, min, max, repere,
    points: [...xs].sort((a, b) => a - b).map(point),
    cote: [...new Set(cote)].sort((a, b) => a - b).map(point),
  };
}

const partsPour = (pt) => {
  const p = parts(pt.res[pt.meilleur]);
  const ca = pt.res[pt.meilleur].ca || 1;
  return [p.net, p.cotis, p.impot + p.is, p.frais].map((v) => (v / ca) * pt.x);
};

export function courbe(s) {
  const X = (x) => +(((x - s.min) / (s.max - s.min)) * 1000).toFixed(1);
  const Y = (v) => +(500 - (v / s.max) * 480).toFixed(1);
  const cumuls = s.points.map((pt) => partsPour(pt).reduce((a, v) => [...a, a[a.length - 1] + v], [0]));
  const aires = ["net", "cotis", "impot", "frais"].map((c, i) => {
    const haut = s.points.map((pt, j) => `${X(pt.x)} ${Y(cumuls[j][i + 1])}`);
    const bas = s.points.map((pt, j) => `${X(pt.x)} ${Y(cumuls[j][i])}`).reverse();
    return `<path class="a-${c}" d="M${haut.join("L")}L${bas.join("L")}Z"/>`;
  }).join("");
  const partImpots = (pt) => partsPour(pt)[2] / pt.x;
  const monte = s.points.every((pt, i) => i === 0 || partImpots(pt) >= partImpots(s.points[i - 1]) - 0.03)
    && partImpots(s.points[s.points.length - 1]) > partImpots(s.points[0]) + 0.02;
  const titre = !monte ? "Où va votre argent, selon ce que vous facturez"
    : s.tjm ? "Plus le tarif monte, plus la part d’impôts grandit" : "Plus vous facturez, plus la part d’impôts grandit";
  const actuel = s.repere ? s.points.find((pt) => pt.x === s.valeur) : s.points[s.points.length - 1];
  const p = partsPour(actuel);
  const px = X(actuel.x) / 10;
  const graduations = [0, 1, 2, 3, 4].map((i) => s.min + ((s.max - s.min) / 4) * i);
  return `<h2 id="titre-courbe">${titre}</h2>
<div class="courbe"><p class="courbe-titre"><b>${fmt(p[0])} pour vous</b> sur ${fmt(actuel.x)}</p>
<svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">${aires}<path class="repere" d="M${X(actuel.x)} 500V${Y(actuel.x)}"/></svg>
<i class="point" style="left:${px}%;top:${(Y(p[0]) / 5).toFixed(1)}%"></i></div>
<div class="axe" aria-hidden="true">${graduations.map((g) => `<span>${fmt(g)}</span>`).join("")}</div>
<ul class="legende">${[["net", "pour vous"], ["cotis", "de cotisations"], ["impot", "d’impôts"], ["frais", "de frais"]].map(([c, l], i) => `<li class="l-${c}"><b>${fmt(p[i])}</b> ${l}</li>`).join("")}</ul>
<p class="note">${s.tjm ? "Partage d’une journée facturée, selon le tarif par jour" : "Partage de l’année, selon le chiffre d’affaires"}, avec le statut le plus avantageux et vos réglages.</p>`;
}

export function cote(s) {
  const n = (x) => fmt(x).replace(/\u00a0€$/, "");
  const horsPlafond = s.cote.some((pt) => !pt.res.micro.eligible);
  return `<h2>La cote des statuts</h2>
<p class="note" id="note-cote">Net par mois après impôt, en euros, avec vos réglages</p>
<table class="tableau cote" aria-describedby="note-cote"><thead><tr><th scope="col">${s.tjm ? "TJM" : "CA"}</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th></tr></thead><tbody>${s.cote.map((pt) => `<tr${pt.x === s.valeur ? ' class="actuel" aria-current="true"' : ""}><th scope="row">${n(pt.x)}</th>${STATUTS.map((k) => `<td>${pt.res[k].eligible ? n(pt.res[k].net / 12) : "–"}</td>`).join("")}</tr>`).join("")}</tbody></table>
${horsPlafond ? '<p class="note">Un tiret : le plafond de la micro est dépassé.</p>' : ""}`;
}
