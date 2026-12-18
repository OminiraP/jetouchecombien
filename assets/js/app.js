import { simulerTout, caDepuisTJM, fmt } from "./moteur.js";
import { SOURCES } from "./taux-2026.js";

const $ = (id) => document.getElementById(id);
const nombre = (id) => Math.max(0, parseFloat($(id).value) || 0);

const NOMS = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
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

function carte(cle, r, meilleur) {
  const lignes = r.detail
    .filter(([, v]) => v > 0.5)
    .map(([label, v]) => `<tr><td>${label}</td><td>${fmt(v)}</td></tr>`)
    .join("");
  const alertes = r.alertes.map((a) => `<li>${a}</li>`).join("");
  const extra = cle === "sasu"
    ? `<p class="repartition">Salaire net ${fmt(r.remuneration)} + dividendes nets ${fmt(r.dividendes * (1 - 0.314))} par an</p>`
    : "";
  return `
    <article class="carte resultat ${meilleur ? "meilleur" : ""} ${r.eligible ? "" : "inaccessible"}">
      ${meilleur ? '<span class="etiquette">Le plus avantageux</span>' : ""}
      <h3>${NOMS[cle]}</h3>
      <p class="sous-titre">${SOUS_TITRES[cle]}</p>
      <p class="montant">${fmt(r.net / 12)}<span> net / mois</span></p>
      <p class="annuel">${fmt(r.net)} net par an, après impôt</p>
      ${extra}
      <details>
        <summary>Voir le détail</summary>
        <table>
          <tr><td>Chiffre d'affaires</td><td>${fmt(r.ca)}</td></tr>
          ${r.charges > 0 ? `<tr><td>Frais professionnels</td><td>${fmt(r.charges)}</td></tr>` : ""}
          ${lignes}
          <tr class="total"><td>Net avant impôt sur le revenu</td><td>${fmt(r.netAvantImpot)}</td></tr>
          <tr class="total"><td>Net après impôt</td><td>${fmt(r.net)}</td></tr>
        </table>
      </details>
      ${alertes ? `<ul class="alertes">${alertes}</ul>` : ""}
    </article>`;
}

function calculer() {
  const e = lireFormulaire();
  $("bloc-tjm").hidden = e.mode !== "tjm";
  $("bloc-ca").hidden = e.mode !== "ca";
  $("ca-resume").textContent = `Chiffre d'affaires annuel simulé : ${fmt(e.ca)} HT`;
  if (e.ca <= 0) {
    $("cartes").innerHTML = '<p class="vide">Saisissez un TJM ou un chiffre d\'affaires pour voir le résultat.</p>';
    return;
  }
  const res = simulerTout(e);
  const meilleur = Object.keys(res)
    .filter((k) => res[k].eligible)
    .reduce((a, b) => (res[b].net > res[a].net ? b : a));
  $("cartes").innerHTML = Object.keys(res).map((k) => carte(k, res[k], k === meilleur)).join("");
  const params = e.mode === "tjm"
    ? new URLSearchParams({ tjm: nombre("tjm"), jours: nombre("jours"), activite: e.activite })
    : new URLSearchParams({ ca: Math.round(e.ca), activite: e.activite });
  history.replaceState(null, "", `?${params}`);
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
  $("formulaire").addEventListener("input", calculer);
  $("formulaire").addEventListener("change", calculer);
  calculer();
}

initialiser();
