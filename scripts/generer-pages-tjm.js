// Pages SEO « TJM X € en net » (dossier /tjm/).
// Ne pas lancer directement : utiliser node scripts/generer-site.js (régénère tout le site et le sitemap).
import { simulerTout, fmt } from "../assets/js/moteur.js";
import { ANNEE, MICRO, IS, PUMA } from "../assets/js/taux-2026.js";
import { page, filAriane, faqJsonLd, nb, mois, pct, pct1, DATE_MAJ_FR, ICONE_ATTENTION } from "./gabarit.js";

export const PALIERS = [200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 1000, 1100, 1200, 1500];
const JOURS_REF = 200;
const JOURS_VARIANTES = [160, 180, 200, 218];
const BASE = { activite: "bnc", charges: 1500, fraisSociete: 2000, parts: 1, couple: false, autresRevenus: 0 };
const NOMS = { micro: "micro-entreprise", eurl: "EURL", sasu: "SASU" };
const AVEC_ARTICLE = { micro: "la micro-entreprise", eurl: "l'EURL", sasu: "la SASU" };
const NOMS_MAJ = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };

export const cheminPalier = (tjm) => `/tjm/${tjm}-euros-en-net/`;

function simuler(tjm, jours, activite = "bnc") {
  const r = simulerTout({ ...BASE, activite, ca: tjm * jours });
  const ordre = ["micro", "eurl", "sasu"].filter((k) => r[k].eligible).sort((a, b) => r[b].net - r[a].net);
  return { ca: tjm * jours, r, meilleur: ordre[0], ordre };
}

function pagePalier(tjm, i) {
  const ref = simuler(tjm, JOURS_REF);
  const { r, meilleur, ca } = ref;
  const micro = r.micro;
  const plafond = MICRO.activites.bnc.plafondCA;
  const joursMaxMicro = Math.floor(plafond / tjm);
  const joursTVA = Math.floor(MICRO.franchiseTVA.services / tjm);
  const microBIC = simuler(tjm, JOURS_REF, "bicServices").r.micro;
  const precedent = PALIERS[i - 1];
  const suivant = PALIERS[i + 1];
  const chemin = cheminPalier(tjm);
  const lienSimu = `/?tjm=${tjm}&amp;jours=${JOURS_REF}&amp;activite=bnc`;

  // Paragraphe micro : accessible ou non à 200 jours
  const texteMicro = micro.eligible
    ? `<p>À ${JOURS_REF} jours, votre chiffre d'affaires de ${fmt(ca)} reste sous le plafond de la micro-entreprise (${fmt(plafond)} en profession libérale). Vous payez ${fmt(micro.cotisations)} de cotisations (25,8 % du CA, formation professionnelle comprise), puis ${fmt(micro.impot)} d'impôt sur le revenu. Il vous reste <strong>${mois(micro.net)} par mois</strong>, soit ${pct(micro.net / ca)} de ce que vous facturez. Attention : la micro reste possible tant que vous ne dépassez pas ${joursMaxMicro} jours facturés dans l'année à ce tarif.</p>`
    : `<p>À ${JOURS_REF} jours, votre chiffre d'affaires de ${fmt(ca)} dépasse le plafond de la micro-entreprise (${fmt(plafond)} en profession libérale). À ${nb(tjm)} € par jour, la micro n'est accessible durablement que jusqu'à <strong>${joursMaxMicro} jours facturés par an</strong> (un dépassement est toléré une année, pas deux de suite). Au-delà, il faut passer en société (EURL ou SASU) ou en entreprise individuelle au réel. Pour information, si la micro était accessible, elle vous laisserait environ ${mois(micro.net)} par mois.</p>`;

  const texteTVA = ca > MICRO.franchiseTVA.services
    ? `<p>Côté TVA, la franchise s'arrête à ${fmt(MICRO.franchiseTVA.services)} de chiffre d'affaires pour une prestation de services, soit ${joursTVA} jours à ${nb(tjm)} €. À ${JOURS_REF} jours, vous devez donc facturer la TVA à 20 % en plus de votre TJM. Ce n'est pas un coût pour vous si vos clients sont des entreprises : ils la récupèrent.</p>`
    : `<p>Côté TVA, vous restez sous la franchise de ${fmt(MICRO.franchiseTVA.services)} : vous n'avez pas à facturer de TVA tant que vous ne dépassez pas ${joursTVA} jours à ${nb(tjm)} €.</p>`;

  const s = r.sasu;
  const beneficeSASU = s.is > 0 ? s.dividendes + s.is : 0;
  const texteSASU = s.dividendes > 0
    ? `<p>En SASU, la meilleure répartition trouvée est un salaire brut de ${fmt(s.salaireBrut)} par an pour le président, puis ${fmt(s.dividendes)} de dividendes. La société paie ${fmt(s.is)} d'impôt sur les sociétés${beneficeSASU > IS.seuilTauxReduit ? ` (15 % jusqu'à ${fmt(IS.seuilTauxReduit)} de bénéfice, 25 % au-delà)` : " (au taux réduit de 15 %)"}, et les dividendes sont taxés à 31,4 %. Résultat : <strong>${mois(s.net)} par mois</strong> après impôt.</p>`
    : `<p>En SASU, à ce niveau de chiffre d'affaires, le simulateur verse tout en salaire (${fmt(s.salaireBrut)} brut par an). Les cotisations du régime général étant élevées, il vous reste <strong>${mois(s.net)} par mois</strong> après impôt.</p>`;

  const ecartEURL = r.eurl.net - s.net;
  const texteEURL = `<p>En EURL, tout le bénéfice (${fmt(ca - BASE.charges - BASE.fraisSociete)} après frais) est versé au gérant. Ses cotisations de travailleur non salarié s'élèvent à ${fmt(r.eurl.cotisations)}, puis ${fmt(r.eurl.impot)} d'impôt sur le revenu. Il vous reste <strong>${mois(r.eurl.net)} par mois</strong>, ${Math.abs(ecartEURL) / 12 < 30 ? "pratiquement autant qu'en SASU" : `soit ${fmt(Math.abs(ecartEURL) / 12)} ${ecartEURL >= 0 ? "de plus" : "de moins"} qu'en SASU chaque mois`}.</p>`;

  const textePuma = s.risquePuma
    ? `\n      <p>Attention : avec si peu de salaire, une cotisation maladie supplémentaire (taxe PUMa, jusqu'à ${pct1(PUMA.tauxMax)} d'une partie des dividendes) peut être due. Elle n'est pas comptée ici.</p>`
    : "";

  const nomMeilleur = NOMS[meilleur];
  const second = ref.ordre[1];
  const ecart = r[meilleur].net - r[second].net;

  const lignesStatuts = ["micro", "eurl", "sasu"].map((k) => {
    const x = r[k];
    const classe = k === meilleur ? ' class="meilleure-ligne"' : "";
    if (!x.eligible) return `          <tr><th scope="row">${NOMS_MAJ[k]}</th><td colspan="3"><span class="hors">hors plafond (${fmt(plafond)} maximum)</span></td></tr>`;
    return `          <tr${classe}><th scope="row">${NOMS_MAJ[k]}</th><td>${fmt(x.netAvantImpot)}</td><td>${fmt(x.net)}</td><td><strong>${mois(x.net)}</strong></td></tr>`;
  }).join("\n");

  const lignesJours = JOURS_VARIANTES.map((j) => {
    const v = simuler(tjm, j);
    const cell = (k) => (v.r[k].eligible ? mois(v.r[k].net) : `<span class="hors">hors plafond</span>`);
    return `          <tr><th scope="row">${j} jours</th><td>${fmt(v.ca)}</td><td>${cell("micro")}</td><td>${cell("eurl")}</td><td>${cell("sasu")}</td><td>${NOMS_MAJ[v.meilleur]}</td></tr>`;
  }).join("\n");

  let texteVoisins = "";
  if (suivant) {
    const sv = simuler(suivant, JOURS_REF);
    const gain = sv.r[sv.meilleur].net - r[meilleur].net;
    texteVoisins = `<p>Passer de ${nb(tjm)} € à ${nb(suivant)} € de TJM augmente votre chiffre d'affaires de ${fmt((suivant - tjm) * JOURS_REF)} par an, mais votre revenu net seulement de ${fmt(gain / 12)} par mois (${fmt(gain)} par an) avec le statut le plus avantageux. La différence part en cotisations et en impôts.</p>`;
  }

  const faq = [
    [`Combien gagne-t-on par mois avec un TJM de ${nb(tjm)} € ?`,
      `Avec ${JOURS_REF} jours facturés, un TJM de ${nb(tjm)} € donne ${fmt(ca)} de chiffre d'affaires par an. Après cotisations et impôt sur le revenu (célibataire, sans autre revenu), il reste environ ${mois(r[meilleur].net)} par mois en ${nomMeilleur}, le statut le plus avantageux dans ce cas.`],
    [`Peut-on rester en micro-entreprise avec un TJM de ${nb(tjm)} € ?`,
      `Oui, tant que le chiffre d'affaires annuel ne dépasse pas ${fmt(plafond)} en profession libérale, soit ${joursMaxMicro} jours facturés à ${nb(tjm)} €. Un dépassement est toléré une année, mais pas deux années de suite.${micro.eligible ? ` À ${JOURS_REF} jours, c'est le cas.` : ` À ${JOURS_REF} jours, ce plafond est dépassé.`}`],
    [`Quel statut choisir avec un TJM de ${nb(tjm)} € ?`,
      `Dans notre simulation à ${JOURS_REF} jours, ${ecart / 12 < 30 ? `${AVEC_ARTICLE[meilleur]} et ${AVEC_ARTICLE[second]} font pratiquement jeu égal (moins de 30 € d'écart par mois)` : `${AVEC_ARTICLE[meilleur]} laisse le plus de revenu net, avec ${fmt(ecart / 12)} de plus par mois que ${AVEC_ARTICLE[second]}`}. Le bon choix dépend aussi de votre protection sociale, de vos frais réels et de votre foyer fiscal : faites valider par un expert-comptable.`],
  ];

  const jsonld = [
    filAriane([["Accueil", "/"], ["TJM en net", "/tjm/"], [`TJM ${nb(tjm)} €`, chemin]]),
    faqJsonLd(faq),
  ];

  const navPaliers = PALIERS.map((p) => (p === tjm
    ? `<li><span aria-current="page">${nb(p)} €</span></li>`
    : `<li><a href="${cheminPalier(p)}">${nb(p)} €</a></li>`)).join("");

  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/tjm/">TJM en net</a> › TJM ${nb(tjm)} €</nav>
    <section class="intro">
      <h1>TJM ${nb(tjm)}&nbsp;€ : combien en net par mois en ${ANNEE}&nbsp;?</h1>
      <p class="chapo">Avec un TJM de ${nb(tjm)} € et ${JOURS_REF} jours facturés, vous faites ${fmt(ca)} de chiffre d'affaires. Il vous reste environ <strong>${mois(r[meilleur].net)} net par mois</strong> après cotisations et impôt, en ${nomMeilleur}.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>

    <section class="carte">
      <h2>Revenu net selon le statut, à ${JOURS_REF} jours par an</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Statut</th><th scope="col">Net avant impôt / an</th><th scope="col">Net après impôt / an</th><th scope="col">Par mois</th></tr></thead>
        <tbody>
${lignesStatuts}
        </tbody>
      </table>
      </div>
      <p class="note">Profession libérale non réglementée (consultant, développeur…), célibataire sans autre revenu, ${fmt(BASE.charges)} de frais professionnels par an et ${fmt(BASE.fraisSociete)} de frais de gestion pour une société.</p>
      <p><a class="bouton" href="${lienSimu}">Refaire le calcul avec ma situation</a></p>
    </section>

    <section class="carte">
      <h2>Selon le nombre de jours facturés</h2>
      <p>Un freelance à temps plein facture souvent entre 180 et 220 jours par an. Voici votre revenu net mensuel, après impôt, à ${nb(tjm)} € par jour :</p>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Jours</th><th scope="col">CA annuel</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignesJours}
        </tbody>
      </table>
      </div>
    </section>

    <section class="carte texte-seo">
      <h2>Le détail par statut</h2>
      <h3>Micro-entreprise</h3>
      ${texteMicro}
      <p>Si votre activité relève des prestations de services commerciales ou artisanales (BIC), les cotisations sont plus faibles (21,4 %) et la micro vous laisserait environ ${mois(microBIC.net)} par mois${microBIC.eligible ? "" : " si elle était accessible"}.</p>
      <h3>EURL à l'impôt sur les sociétés</h3>
      ${texteEURL}
      <h3>SASU</h3>
      ${texteSASU}${textePuma}
      <h3>TVA</h3>
      ${texteTVA}
      ${texteVoisins}
      <p>Au-delà du revenu, chaque statut a ses propres règles (protection sociale, formalités, responsabilité). Pour choisir, lisez nos comparatifs <a href="/statuts/micro-entreprise-ou-eurl/">micro-entreprise ou EURL</a>, <a href="/statuts/micro-entreprise-ou-sasu/">micro-entreprise ou SASU</a> et <a href="/statuts/eurl-ou-sasu/">EURL ou SASU</a>.</p>
    </section>

    <section class="carte texte-seo">
      <h2>Questions fréquentes</h2>
${faq.map(([q, a]) => `      <h3>${q}</h3>\n      <p>${a}</p>`).join("\n")}
    </section>

    <section class="carte texte-seo">
      <h2>Autres TJM</h2>
      <nav class="liens-paliers" aria-label="Autres TJM"><ul>${navPaliers}</ul></nav>
      <p class="voisins">${precedent ? `<a href="${cheminPalier(precedent)}">TJM précédent : ${nb(precedent)} €</a>` : ""}${suivant ? `<a href="${cheminPalier(suivant)}">TJM suivant : ${nb(suivant)} €</a>` : ""}</p>
      <p class="avertissement petit">Simulation indicative, ne remplace pas un expert-comptable. Hypothèses : année complète, taux ${ANNEE}, sans ACRE, sans TVA, président de SASU sans mutuelle ni prévoyance, dividendes au prélèvement forfaitaire (31,4 %). Taux vérifiés le ${DATE_MAJ_FR} sur urssaf.fr et impots.gouv.fr.</p>
    </section>`;

  return page({
    titre: `TJM ${nb(tjm)} € en net : ${mois(r[meilleur].net).replace(/\u202f|\u00a0/g, " ")}/mois en ${ANNEE} (micro, EURL, SASU)`,
    description: `TJM de ${nb(tjm)} € : combien il vous reste en net par mois en ${ANNEE} ? Micro ${micro.eligible ? mois(micro.net) : "hors plafond"}, EURL ${mois(r.eurl.net)}, SASU ${mois(s.net)} (${JOURS_REF} jours). Calcul détaillé et simulateur gratuit.`.replace(/\u202f|\u00a0/g, " "),
    chemin,
    jsonld,
    corps,
  });
}

function pageIndex() {
  const lignes = PALIERS.map((tjm) => {
    const { r, meilleur, ca } = simuler(tjm, JOURS_REF);
    return `          <tr><th scope="row"><a href="${cheminPalier(tjm)}">${nb(tjm)} €</a></th><td>${fmt(ca)}</td><td>${r.micro.eligible ? mois(r.micro.net) : '<span class="hors">hors plafond</span>'}</td><td>${mois(r.eurl.net)}</td><td>${mois(r.sasu.net)}</td><td>${NOMS_MAJ[meilleur]}</td></tr>`;
  }).join("\n");
  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › TJM en net</nav>
    <section class="intro">
      <h1>Votre TJM en net par mois, de ${PALIERS[0]} à ${nb(PALIERS.at(-1))}&nbsp;€</h1>
      <p class="chapo">Ce qu'il vous reste chaque mois après cotisations et impôt sur le revenu, pour les TJM les plus courants, en micro-entreprise, EURL et SASU.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>
    <section class="carte">
      <h2>Net mensuel après impôt, à ${JOURS_REF} jours facturés par an</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">TJM</th><th scope="col">CA annuel</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">Profession libérale non réglementée, célibataire sans autre revenu, ${fmt(BASE.charges)} de frais professionnels par an et ${fmt(BASE.fraisSociete)} de frais de gestion pour une société. La micro-entreprise est plafonnée à ${fmt(MICRO.activites.bnc.plafondCA)} de chiffre d'affaires.</p>
      <p><a class="bouton" href="/">Calculer avec mon TJM exact</a></p>
    </section>
    <section class="carte texte-seo">
      <h2>Comment lire ce tableau</h2>
      <p>Le TJM (taux journalier moyen) est le prix d'une journée de travail facturée, hors taxes. Pour passer du TJM au revenu net, on multiplie par le nombre de jours facturés dans l'année, puis on retire les frais, les cotisations sociales et les impôts, qui dépendent du statut.</p>
      <p>Pour choisir entre les statuts, consultez aussi nos <a href="/statuts/">comparatifs de statuts</a> et le <a href="/guides/seuils-cotisations-${ANNEE}/">guide des seuils et cotisations ${ANNEE}</a>. Pour fixer votre tarif à partir du salaire que vous visez, lisez <a href="/guides/calculer-son-tjm/">comment calculer son TJM</a>.</p>
      <p>Chaque page détaille le calcul pour un TJM : répartition salaire et dividendes en SASU, plafond de la micro-entreprise, seuil de TVA, et revenu selon le nombre de jours facturés.</p>
      <p class="avertissement petit">Simulation indicative, ne remplace pas un expert-comptable. Taux vérifiés le ${DATE_MAJ_FR} sur urssaf.fr et impots.gouv.fr.</p>
    </section>`;
  return page({
    titre: `TJM en net ${ANNEE} : tableau de ${PALIERS[0]} à ${nb(PALIERS.at(-1)).replace(/\u202f|\u00a0/g, " ")} € par jour (micro, EURL, SASU)`,
    description: `Combien touche un freelance par mois selon son TJM ? Tableau ${ANNEE} du revenu net après cotisations et impôt, en micro-entreprise, EURL et SASU, de ${PALIERS[0]} à ${nb(PALIERS.at(-1)).replace(/\u202f|\u00a0/g, " ")} € par jour.`,
    chemin: "/tjm/",
    type: "CollectionPage",
    jsonld: [filAriane([["Accueil", "/"], ["TJM en net", "/tjm/"]])],
    corps,
  });
}

/** Écrit les pages /tjm/ et renvoie leurs chemins (pour le sitemap). */
export function genererPagesTJM(ecrire) {
  ecrire("tjm/index.html", pageIndex());
  PALIERS.forEach((tjm, i) => ecrire(`${cheminPalier(tjm)}index.html`, pagePalier(tjm, i)));
  return ["/tjm/", ...PALIERS.map(cheminPalier)];
}
