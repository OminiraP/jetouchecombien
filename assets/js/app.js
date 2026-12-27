import { simulerTout, caDepuisTJM } from "./moteur.js";
import { SOURCES } from "./taux-2027.js";
import { fmt, STATUTS, NOMS, meilleurStatut, manchette, verdict, centPieces, compte, detailStatut, serie, courbe, cote } from "./rendu.js";

const $ = (id) => document.getElementById(id);
const nombre = (id) => Math.max(0, parseFloat($(id).value) || 0);

function lireFormulaire() {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const tjm = nombre("tjm");
  const jours = nombre("jours");
  const couple = $("couple").value === "1";
  const enfants = Math.floor(nombre("enfants"));
  // Parts fiscales : 1 ou 2, + 0,5 par enfant pour les deux premiers, + 1 à partir du troisième
  const parts = (couple ? 2 : 1) + Math.min(enfants, 2) * 0.5 + Math.max(enfants - 2, 0);
  return {
    mode,
    tjm,
    jours,
    ca: mode === "tjm" ? caDepuisTJM(tjm, jours) : nombre("ca"),
    activite: $("activite").value,
    charges: nombre("charges"),
    fraisSociete: nombre("fraisSociete"),
    couple,
    parts,
    autresRevenus: nombre("autresRevenus"),
    versementLiberatoire: $("versementLiberatoire").checked,
  };
}

// ---------- Mise à jour ----------

let choixVue = null;      // statut choisi par la personne (sinon : le plus avantageux)
let dernierResume = "";
let courbeDemandee = 0;

/** Remplace le contenu seulement s'il change : évite de recharger les images à chaque cran du curseur. */
const contenus = new Map();
function poser(id, html) {
  if (contenus.get(id) === html) return;
  contenus.set(id, html);
  $(id).innerHTML = html;
}

function calculer() {
  const e = lireFormulaire();
  $("bloc-tjm").hidden = e.mode !== "tjm";
  $("bloc-ca").hidden = e.mode !== "ca";
  synchroniserCommandes();
  $("resume-affiner").textContent = `Frais ${fmt(e.charges)}, ${e.couple ? "en couple" : "célibataire"}${e.parts > (e.couple ? 2 : 1) ? " avec enfants" : ""}`;

  const vide = e.ca <= 0;
  document.querySelectorAll("[data-resultat]").forEach((el) => { el.hidden = vide; });
  if (vide) {
    poser("manchette", e.mode === "tjm" ? "Saisissez votre TJM et vos jours facturés" : "Saisissez votre chiffre d’affaires");
    poser("verdict", "");
    dernierResume = "";
    majBarreMobile();
    return;
  }

  const res = simulerTout(e);
  const meilleur = meilleurStatut(res);
  const vue = choixVue || meilleur;

  STATUTS.forEach((k) => {
    document.querySelector(`[data-net="${k}"]`).innerHTML = res[k].eligible
      ? `${fmt(res[k].net / 12)}<span class="visuellement-cache"> par mois</span>`
      : "hors plafond";
    document.querySelector(`input[name="vue"][value="${k}"]`).checked = k === vue;
  });

  poser("manchette", manchette(e, res, vue));
  poser("verdict", verdict(e, res, meilleur));
  poser("tas", centPieces(res[vue]));
  poser("alertes", res[vue].alertes.map((a) => `<li>${a}</li>`).join(""));
  $("alertes").hidden = !res[vue].alertes.length;
  poser("compte", compte(res, vue, meilleur, e.versementLiberatoire));
  poser("detail", detailStatut(vue, res[vue]));
  $("annonce").textContent = `${NOMS[vue]} : il vous reste environ ${fmt(res[vue].net / 12)} par mois après impôt.`;

  cancelAnimationFrame(courbeDemandee);
  courbeDemandee = requestAnimationFrame(() => {
    const s = serie(e);
    poser("courbe", courbe(s));
    poser("cote", cote(s));
  });

  dernierResume = `<span>${NOMS[vue]}, net par mois</span><strong>${fmt(res[vue].net / 12)}</strong>`;
  majBarreMobile();

  const params = e.mode === "tjm"
    ? new URLSearchParams({ tjm: e.tjm, jours: e.jours, activite: e.activite })
    : new URLSearchParams({ ca: Math.round(e.ca), activite: e.activite });
  try { history.replaceState(null, "", `?${params}`); } catch { /* page ouverte hors du site : l'adresse reste telle quelle */ }
}

/** Garde le curseur et les raccourcis de jours alignés sur les champs saisis. */
function synchroniserCommandes() {
  const curseur = $("tjm-curseur");
  if (document.activeElement !== curseur) curseur.value = nombre("tjm");
  const jours = String(Math.round(nombre("jours")));
  document.querySelectorAll("[data-jours]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.jours === jours)));
}

// Barre collante sur mobile : visible tant que la manchette n'est pas à l'écran
let manchetteVisible = true;
function majBarreMobile() {
  const barre = $("barre-mobile");
  barre.innerHTML = dernierResume;
  barre.hidden = !dernierResume || manchetteVisible;
}

function initialiser() {
  // Préremplissage depuis l'URL (?tjm=500 ou ?ca=80000), utile pour les pages SEO
  const q = new URLSearchParams(location.search);
  if (q.has("tjm")) $("tjm").value = q.get("tjm");
  if (q.has("jours")) $("jours").value = q.get("jours");
  if (q.has("ca") && !q.has("tjm")) {
    document.querySelector('input[name="mode"][value="ca"]').checked = true;
    $("ca").value = q.get("ca");
  }
  if (q.has("activite") && $("activite").querySelector(`option[value="${CSS.escape(q.get("activite"))}"]`)) {
    $("activite").value = q.get("activite");
  }
  $("sources").innerHTML = SOURCES.map((s) => `<li><a href="${s.url}" rel="noopener" target="_blank">${s.label}</a></li>`).join("");
  $("tjm-curseur").addEventListener("input", (ev) => { $("tjm").value = ev.target.value; });
  document.querySelectorAll("[data-jours]").forEach((b) => b.addEventListener("click", () => {
    $("jours").value = b.dataset.jours;
    calculer();
  }));
  $("formulaire").addEventListener("input", calculer);
  $("formulaire").addEventListener("change", calculer);
  $("formulaire").addEventListener("submit", (ev) => ev.preventDefault());
  $("onglets").addEventListener("change", (ev) => {
    choixVue = ev.target.value;
    calculer();
  });

  $("copier").addEventListener("click", async () => {
    const bouton = $("copier");
    try {
      await navigator.clipboard.writeText(location.href);
      bouton.textContent = "Lien copié";
    } catch {
      bouton.textContent = "Copiez l’adresse de la page";
    }
    setTimeout(() => { bouton.textContent = "Copier le lien"; }, 2000);
  });
  $("imprimer").addEventListener("click", () => window.print());

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entree]) => {
      manchetteVisible = entree.isIntersecting;
      majBarreMobile();
    }).observe($("manchette"));
  }

  calculer();
}

initialiser();
