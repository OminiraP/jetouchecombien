import { simulerTout, caDepuisTJM, fmt } from "./moteur.js";
import { SOURCES } from "./taux-2026.js";

const $ = (id) => document.getElementById(id);
const nombre = (id) => Math.max(0, parseFloat($(id).value) || 0);

const NOMS = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
const ARTICLES = { micro: "la ", eurl: "l'", sasu: "la " };
const SOUS_TITRES = {
  micro: "Auto-entrepreneur",
  eurl: "Gérant non salarié, 100 % rémunération",
  sasu: "Président, salaire + dividendes",
};

function lireFormulaire() {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const ca = mode === "tjm" ? caDepuisTJM(nombre("tjm"), nombre("jours")) : nombre("ca");
  const couple = $("couple").value === "1";
  const enfants = Math.floor(nombre("enfants"));
  // Parts fiscales : 1 ou 2, + 0,5 par enfant pour les deux premiers, + 1 à partir du troisième
  const parts = (couple ? 2 : 1) + Math.min(enfants, 2) * 0.5 + Math.max(enfants - 2, 0);
  return {
    mode,
    ca,
    activite: $("activite").value,
    charges: nombre("charges"),
    fraisSociete: nombre("fraisSociete"),
    couple,
    parts,
    autresRevenus: nombre("autresRevenus"),
    versementLiberatoire: $("versementLiberatoire").checked,
  };
}

const SEGMENTS = [
  ["net", "Revenu net pour vous"],
  ["cotis", "Cotisations sociales"],
  ["impot", "Impôt sur le revenu"],
  ["is", "Impôt sur les sociétés"],
  ["frais", "Frais"],
];

/** Découpe le CA en parts (net, cotisations, impôts, frais) pour la barre de répartition. */
function parts(r) {
  const net = Math.max(0, r.net);
  const cotis = Math.max(0, r.cotisations);
  const impot = Math.max(0, r.impot);
  const is = Math.max(0, r.is || 0);
  const frais = Math.max(0, r.ca - net - cotis - impot - is);
  return { net, cotis, impot, is, frais };
}

function barre(cle, r) {
  const p = parts(r);
  const total = Object.values(p).reduce((a, b) => a + b, 0) || 1;
  const morceaux = SEGMENTS
    .filter(([k]) => p[k] > 0.5)
    .map(([k, label]) => `<i class="s-${k}" style="flex-basis:${((p[k] / total) * 100).toFixed(2)}%" title="${label} : ${fmt(p[k])}"></i>`)
    .join("");
  const pourcent = r.ca > 0 ? Math.round((p.net / r.ca) * 100) : 0;
  return `
    <div class="barre-statut">
      <div class="nom">${NOMS[cle]}<small>${pourcent} % vous reste</small></div>
      <div class="barre" role="img" aria-label="${NOMS[cle]} : ${pourcent} % du chiffre d'affaires vous reste">${morceaux}</div>
    </div>`;
}

function carte(cle, r, meilleur) {
  const lignes = r.detail
    .filter(([, v]) => v > 0.5)
    .map(([label, v]) => `<tr><td>${label}</td><td>${fmt(v)}</td></tr>`)
    .join("");
  const alertes = r.alertes.map((a) => `<li>${a}</li>`).join("");
  const extra = cle === "sasu"
    ? `<p class="repartition">Salaire net ${fmt(r.remuneration)} + dividendes nets ${fmt(r.dividendes * (1 - 0.314))} par an</p>`
    : "";
  const etiquette = meilleur
    ? '<span class="etiquette">Le plus avantageux</span>'
    : r.eligible ? "" : '<span class="etiquette grise">Hors plafond</span>';
  return `
    <article class="carte resultat ${meilleur ? "meilleur" : ""} ${r.eligible ? "" : "inaccessible"}">
      ${etiquette}
      <h3>${NOMS[cle]}</h3>
      <p class="sous-titre">${SOUS_TITRES[cle]}</p>
      <p class="montant">${fmt(r.net / 12)}<span> net / mois</span></p>
      <p class="annuel">${fmt(r.net)} net par an, après impôt</p>
      ${extra}
      ${alertes ? `<ul class="alertes">${alertes}</ul>` : ""}
      <details>
        <summary>Voir le détail du calcul</summary>
        <table>
          <tr><td>Chiffre d'affaires</td><td>${fmt(r.ca)}</td></tr>
          ${r.charges > 0 ? `<tr><td>Frais professionnels</td><td>${fmt(r.charges)}</td></tr>` : ""}
          ${lignes}
          <tr class="total"><td>Net avant impôt sur le revenu</td><td>${fmt(r.netAvantImpot)}</td></tr>
          <tr class="total"><td>Net après impôt</td><td>${fmt(r.net)}</td></tr>
        </table>
      </details>
    </article>`;
}

function verdict(e, res, meilleur) {
  const r = res[meilleur];
  const autres = Object.keys(res).filter((k) => k !== meilleur && res[k].eligible);
  const second = autres.reduce((a, b) => (a && res[a].net >= res[b].net ? a : b), null);
  const source = e.mode === "tjm"
    ? `${fmt(nombre("tjm"))} par jour × ${Math.round(nombre("jours"))} jours = ${fmt(e.ca)} HT par an`
    : `${fmt(e.ca)} HT de chiffre d'affaires par an`;
  const ecart = second ? (r.net - res[second].net) / 12 : 0;
  return `
    <p class="ligne1">Il vous reste environ, en <strong>${NOMS[meilleur]}</strong> :</p>
    <p class="chiffre">${fmt(r.net / 12)}<span>net / mois</span></p>
    <p class="ligne3">${source}.${second && ecart >= 1
      ? ` <span class="ecart">+${fmt(ecart)} / mois</span> par rapport à ${ARTICLES[second]}${NOMS[second]}.`
      : ""}</p>`;
}

let dernierResume = "";

function calculer() {
  const e = lireFormulaire();
  $("bloc-tjm").hidden = e.mode !== "tjm";
  $("bloc-ca").hidden = e.mode !== "ca";
  synchroniserCommandes();
  $("resume-affiner").textContent = `Frais ${fmt(e.charges)} · ${e.couple ? "en couple" : "célibataire"}${e.parts > (e.couple ? 2 : 1) ? ", avec enfants" : ""}`;

  if (e.ca <= 0) {
    $("verdict").className = "verdict vide";
    $("verdict").innerHTML = "<p>Saisissez un TJM ou un chiffre d'affaires pour voir le résultat.</p>";
    $("repartition").hidden = true;
    $("cartes").innerHTML = "";
    dernierResume = "";
    majBarreMobile();
    return;
  }
  const res = simulerTout(e);
  const meilleur = Object.keys(res)
    .filter((k) => res[k].eligible)
    .reduce((a, b) => (res[b].net > res[a].net ? b : a));

  $("verdict").className = "verdict";
  $("verdict").innerHTML = verdict(e, res, meilleur);
  $("repartition").hidden = false;
  $("repartition").innerHTML = `
    <h2>Où va votre chiffre d'affaires&nbsp;?</h2>
    <p class="aide">Sur ${fmt(e.ca)} facturés, voici ce qui part en cotisations, impôts et frais selon le statut.</p>
    ${Object.keys(res).map((k) => barre(k, res[k])).join("")}
    <ul class="legende">${SEGMENTS.map(([k, label]) => `<li class="s-${k}">${label}</li>`).join("")}</ul>`;
  $("cartes").innerHTML = Object.keys(res).map((k) => carte(k, res[k], k === meilleur)).join("");

  dernierResume = `<span>${NOMS[meilleur]} · net / mois</span><strong>${fmt(res[meilleur].net / 12)}</strong>`;
  majBarreMobile();

  const params = e.mode === "tjm"
    ? new URLSearchParams({ tjm: nombre("tjm"), jours: nombre("jours"), activite: e.activite })
    : new URLSearchParams({ ca: Math.round(e.ca), activite: e.activite });
  history.replaceState(null, "", `?${params}`);
}

/** Garde le curseur et les raccourcis de jours alignés sur les champs saisis. */
function synchroniserCommandes() {
  const curseur = $("tjm-curseur");
  if (document.activeElement !== curseur) curseur.value = nombre("tjm");
  const jours = String(Math.round(nombre("jours")));
  document.querySelectorAll("[data-jours]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.jours === jours)));
}

// Barre collante sur mobile : visible tant que les résultats ne sont pas à l'écran
let resultatsVisibles = false;
function majBarreMobile() {
  const barre = $("barre-mobile");
  barre.innerHTML = dernierResume;
  barre.hidden = !dernierResume;
  barre.classList.toggle("cachee", resultatsVisibles);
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

  $("copier").addEventListener("click", async () => {
    const bouton = $("copier");
    try {
      await navigator.clipboard.writeText(location.href);
      bouton.textContent = "Lien copié ✓";
    } catch {
      bouton.textContent = "Copiez l'adresse de la page";
    }
    setTimeout(() => { bouton.textContent = "Copier le lien de cette simulation"; }, 2000);
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entree]) => {
      resultatsVisibles = entree.isIntersecting;
      majBarreMobile();
    }, { threshold: 0.15 }).observe($("resultats"));
  }

  // Sur grand écran, la section « Affiner » est ouverte d'emblée
  if (matchMedia("(min-width: 901px)").matches) document.querySelector(".affiner").open = true;

  calculer();
}

initialiser();
