import { simulerTout, caDepuisTJM, fmt as fmtMoteur } from "./moteur.js";
import { ANNEE, SOURCES } from "./taux-2027.js";

// Les polices du site n'ont pas l'espace fine insécable (U+202F) : on utilise l'espace insécable classique.
const fmt = (n) => fmtMoteur(n).replace(/\u202f/g, "\u00a0");
const $ = (id) => document.getElementById(id);
const nombre = (id) => Math.max(0, parseFloat($(id).value) || 0);

const NOMS = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
const NOMS_PHRASE = { micro: "micro-entreprise", eurl: "EURL", sasu: "SASU" };
const ARTICLES = { micro: "la ", eurl: "l’", sasu: "la " };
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
  ["net", "Ce qui vous reste"],
  ["cotis", "Cotisations sociales"],
  ["impot", "Impôt sur le revenu"],
  ["is", "Impôt sur les sociétés"],
  ["frais", "Frais"],
];

const STATUTS = ["micro", "eurl", "sasu"];
const fmtMoins = (n) => `−${fmt(n)}`;

/** Découpe le CA en parts (net, cotisations, impôts, frais) : leur somme redonne le CA. */
function parts(r) {
  const net = Math.max(0, r.net);
  const cotis = Math.max(0, r.cotisations);
  const impot = Math.max(0, r.impot);
  const is = Math.max(0, r.is || 0);
  const frais = Math.max(0, r.ca - net - cotis - impot - is);
  return { net, cotis, impot, is, frais };
}

// ---------- Le ticket ----------

function ligne(classe, label, montant, depart = false) {
  return `<div${depart ? ' class="depart"' : ""}><dt>${classe ? `<span class="pastille s-${classe}" aria-hidden="true"></span>` : ""}${label}</dt><span class="points" aria-hidden="true"></span><dd>${montant}</dd></div>`;
}

function ticket(cle, r, e, meilleur) {
  const p = parts(r);
  const vl = e.versementLiberatoire && cle === "micro";
  const lignes = [
    ligne("", "Chiffre d’affaires HT", fmt(r.ca), true),
    p.frais > 0.5 ? ligne("frais", cle === "micro" ? "Frais professionnels" : "Frais (pro et société)", fmtMoins(p.frais)) : "",
    ligne("cotis", "Cotisations sociales", fmtMoins(p.cotis)),
    p.is > 0.5 ? ligne("is", "Impôt sur les sociétés", fmtMoins(p.is)) : "",
    ligne("impot", vl ? "Impôt (versement libératoire)" : "Impôt sur le revenu", fmtMoins(p.impot)),
  ].join("");
  const detail = r.detail
    .filter(([, v]) => v > 0.5)
    .map(([label, v]) => `<tr><td>${label}</td><td>${fmt(v)}</td></tr>`)
    .join("");
  const alertes = r.alertes.map((a) => `<li>${a}</li>`).join("");
  const tampon = cle === meilleur
    ? '<p class="tampon" aria-hidden="true">Le plus avantageux</p>'
    : r.eligible ? "" : '<p class="tampon gris" aria-hidden="true">Hors plafond</p>';
  const date = new Intl.DateTimeFormat("fr-FR").format(new Date());
  return `
    <header class="ticket-tete">
      <p class="marque">Je touche combien&nbsp;?</p>
      <p>Simulation du ${date}</p>
      <p>Taux ${ANNEE}</p>
    </header>
    <div class="ticket-statut"><p><b>${NOMS[cle]}</b><span>${SOUS_TITRES[cle]}</span></p>${tampon}</div>
    <dl class="lignes">${lignes}</dl>
    <div class="total">
      <p class="reste">Il vous reste, après impôt</p>
      <p class="mois">${fmt(r.net / 12)}<span>par mois</span></p>
      <p class="an">soit ${fmt(r.net)} par an</p>
    </div>
    ${cle === "sasu" ? `<p class="repartition-sasu">dont salaire net ${fmt(r.remuneration)} et dividendes nets ${fmt(r.dividendes * (1 - 0.314))} par an</p>` : ""}
    ${alertes ? `<ul class="alertes">${alertes}</ul>` : ""}
    <details>
      <summary>Voir le calcul détaillé</summary>
      <table>
        <tr><td>Chiffre d’affaires</td><td>${fmt(r.ca)}</td></tr>
        ${r.charges > 0 ? `<tr><td>Frais professionnels</td><td>${fmt(r.charges)}</td></tr>` : ""}
        ${detail}
        <tr class="total-ligne"><td>Net avant impôt sur le revenu</td><td>${fmt(r.netAvantImpot)}</td></tr>
        <tr class="total-ligne"><td>Net après impôt</td><td>${fmt(r.net)}</td></tr>
      </table>
    </details>
    <p class="ticket-pied">Simulation indicative, ne remplace pas un expert-comptable.</p>`;
}

// ---------- La comparaison « sur 100 € » ----------

function ligneStatut(cle, r, meilleur) {
  const p = parts(r);
  const total = Object.values(p).reduce((a, b) => a + b, 0) || 1;
  const morceaux = SEGMENTS
    .filter(([k]) => p[k] > 0.5)
    .map(([k, label]) => `<i class="s-${k}" style="flex-basis:${((p[k] / total) * 100).toFixed(2)}%" title="${label} : ${fmt(p[k])}"></i>`)
    .join("");
  const sur100 = r.ca > 0 ? Math.round((p.net / r.ca) * 100) : 0;
  const note = cle === meilleur ? "le plus avantageux" : r.eligible ? SOUS_TITRES[cle].toLowerCase() : "hors plafond";
  return `
    <div class="statut-ligne${cle === meilleur ? " meilleur" : ""}">
      <p class="nom">${NOMS[cle]}<small>${note}</small></p>
      <div class="barre" role="img" aria-label="${NOMS[cle]} : sur 100 € facturés, il vous reste ${sur100} €">${morceaux}</div>
      <p class="reste"><strong>${sur100}&nbsp;€</strong>sur 100&nbsp;€</p>
    </div>`;
}

function phraseVerdict(e, res, meilleur) {
  const autres = STATUTS.filter((k) => k !== meilleur && res[k].eligible);
  const second = autres.reduce((a, b) => (a && res[a].net >= res[b].net ? a : b), null);
  const ecart = second ? (res[meilleur].net - res[second].net) / 12 : 0;
  const source = e.mode === "tjm"
    ? `À ${fmt(nombre("tjm"))} par jour pendant ${Math.round(nombre("jours"))} jours (${fmt(e.ca)} HT par an)`
    : `Avec ${fmt(e.ca)} HT de chiffre d’affaires par an`;
  if (!second || ecart < 1) return `${source}, ${ARTICLES[meilleur]}<strong>${NOMS_PHRASE[meilleur]}</strong> vous laisse le plus.`;
  const presque = ecart < 50 ? " C’est presque égal : regardez aussi la protection sociale et les formalités." : "";
  return `${source}, ${ARTICLES[meilleur]}<strong>${NOMS_PHRASE[meilleur]}</strong> vous laisse le plus, soit ${fmt(ecart)} de plus par mois qu’avec ${ARTICLES[second]}${NOMS_PHRASE[second]}.${presque}`;
}

// ---------- Mise à jour ----------

let choixVue = null;      // statut choisi par la personne (sinon : le plus avantageux)
let derniereVue = null;
let premierRendu = true;
let dernierResume = "";

function calculer() {
  const e = lireFormulaire();
  $("bloc-tjm").hidden = e.mode !== "tjm";
  $("bloc-ca").hidden = e.mode !== "ca";
  synchroniserCommandes();
  $("resume-affiner").textContent = `Frais ${fmt(e.charges)}, ${e.couple ? "en couple" : "célibataire"}${e.parts > (e.couple ? 2 : 1) ? " avec enfants" : ""}`;

  if (e.ca <= 0) {
    $("ticket").className = "ticket vide";
    $("ticket").innerHTML = '<p>Saisissez votre TJM pour imprimer votre ticket.</p><p class="ticket-pied">Simulation indicative, ne remplace pas un expert-comptable.</p>';
    $("repartition").innerHTML = "";
    $("verdict").textContent = "";
    document.querySelectorAll("[data-net]").forEach((el) => { el.textContent = ""; });
    dernierResume = "";
    majBarreMobile();
    return;
  }

  const res = simulerTout(e);
  const meilleur = STATUTS.filter((k) => res[k].eligible).reduce((a, b) => (res[b].net > res[a].net ? b : a));
  const vue = choixVue || meilleur;

  STATUTS.forEach((k) => {
    document.querySelector(`[data-net="${k}"]`).innerHTML = res[k].eligible
      ? `${fmt(res[k].net / 12)}<span class="visuellement-cache"> par mois</span>`
      : "hors plafond";
    const radio = document.querySelector(`input[name="vue"][value="${k}"]`);
    radio.checked = k === vue;
  });

  const t = $("ticket");
  t.className = "ticket";
  t.innerHTML = ticket(vue, res[vue], e, meilleur);
  if (derniereVue && derniereVue !== vue) {
    t.classList.add("imprime");
  }
  derniereVue = vue;

  $("repartition").innerHTML = STATUTS.map((k) => ligneStatut(k, res[k], meilleur)).join("");
  if (premierRendu) {
    $("repartition").querySelectorAll(".barre").forEach((b) => b.classList.add("pousse"));
    premierRendu = false;
  }
  $("verdict").innerHTML = phraseVerdict(e, res, meilleur);
  $("annonce").textContent = `${NOMS[vue]} : il vous reste environ ${fmt(res[vue].net / 12)} par mois après impôt.`;

  dernierResume = `<span>${NOMS[vue]}, net par mois</span><strong>${fmt(res[vue].net / 12)}</strong>`;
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

// Barre collante sur mobile : visible tant que le ticket n'est pas à l'écran
let ticketVisible = false;
function majBarreMobile() {
  const barre = $("barre-mobile");
  barre.innerHTML = dernierResume;
  barre.hidden = !dernierResume || ticketVisible;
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
      ticketVisible = entree.isIntersecting;
      majBarreMobile();
    }, { threshold: 0.2 }).observe($("ticket"));
  }

  calculer();
}

initialiser();
