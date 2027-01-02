// Pages SEO « comparatifs de statuts » (dossier /statuts/) et guide des seuils et cotisations (dossier /guides/).
// Ne pas lancer directement : utiliser node scripts/generer-site.js (régénère tout le site et le sitemap).
import { simulerTout, fmt, remunerationTNS, cotisationsSalaire } from "../assets/js/moteur.js";
import { ANNEE, PASS, MICRO, TNS, IS, DIVIDENDES, IR, SOURCES } from "../assets/js/taux-2027.js";
import { page, filAriane, faqJsonLd, blocAffiliation, nb, mois, pct, pct1, texteBrut, DATE_MAJ_FR, ICONE_ATTENTION } from "./gabarit.js";
import { cheminPalier } from "./generer-pages-tjm.js";

const BASE = { activite: "bnc", charges: 1500, fraisSociete: 2000, parts: 1, couple: false, autresRevenus: 0 };
const NOMS = { micro: "micro-entreprise", eurl: "EURL", sasu: "SASU" };
const NOMS_MAJ = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
const ARTICLE = { micro: "la micro-entreprise", eurl: "l'EURL", sasu: "la SASU" };
const CA_TABLEAU = [30000, 50000, 70000, 83600, 100000, 120000, 150000, 200000];
const CA_FRAIS = 60000;
const FRAIS_TABLEAU = [0, 5000, 10000, 15000, 20000, 25000];
const GUIDE = "/guides/seuils-cotisations/";
const PFU = DIVIDENDES.pfuIR + DIVIDENDES.prelevementsSociaux;
const bnc = MICRO.activites.bnc;

const simuler = (ca, extra = {}) => simulerTout({ ...BASE, ...extra, ca });

/** Frais réels annuels (par pas de 500 €) à partir desquels la société b laisse plus que a. */
function seuilFrais(ca, a, b) {
  for (let ch = 0; ch <= ca; ch += 500) {
    const r = simuler(ca, { charges: ch });
    if (r[b].net >= r[a].net) return ch;
  }
  return null;
}

/** Premier CA (par pas de 5 000 €) à partir duquel b laisse durablement au moins 30 € par mois de plus que a. */
function seuilCA(a, b, min = 30000, max = 300000) {
  let trouve = null;
  for (let ca = max; ca >= min; ca -= 5000) {
    const r = simuler(ca);
    if ((r[b].net - r[a].net) / 12 >= 30) trouve = ca; else break;
  }
  return trouve;
}

// ---------- Ratios calculés avec le moteur ----------
const tns = remunerationTNS(50000);
const ratioTNS = tns.cotisations / tns.net;
const sal = cotisationsSalaire(30000);
const ratioSalaire = (sal.cout - sal.net) / sal.net;
const minimumTNS = remunerationTNS(0).cotisations;

// ---------- Critères de comparaison ----------
const CRITERES = [
  ["Statut social du dirigeant", "Travailleur indépendant (SSI, ou Cipav pour certaines professions réglementées)", "Travailleur non salarié (SSI)", "Assimilé salarié (régime général, sans assurance chômage)"],
  ["Calcul des cotisations", `${pct1(bnc.cotis + bnc.cfp)} du chiffre d'affaires encaissé (profession libérale, ${ANNEE})`, `Environ ${pct(ratioTNS)} de la rémunération nette du gérant`, `Environ ${pct(ratioSalaire)} du salaire net du président (parts patronale et salariale)`],
  ["Cotisations sans revenu", "Aucune : pas de chiffre d'affaires, pas de cotisations", `Cotisations minimales d'environ ${fmt(minimumTNS)} par an, même sans rémunération`, "Aucune si aucun salaire n'est versé (mais aucun droit social acquis)"],
  ["Frais réels", "Non déductibles (abattement forfaitaire pour l'impôt)", "Déductibles du résultat", "Déductibles du résultat"],
  ["Plafond de chiffre d'affaires", `${fmt(MICRO.activites.bicServices.plafondCA)} (services) ou ${fmt(MICRO.activites.bicVente.plafondCA)} (vente)`, "Aucun", "Aucun"],
  ["Imposition", "Impôt sur le revenu après abattement (34 % en profession libérale), ou versement libératoire sous conditions", `Impôt sur le revenu par défaut ; sur option, impôt sur les sociétés (${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)} de bénéfice, puis ${pct(IS.tauxNormal)})`, `Impôt sur les sociétés (${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)} de bénéfice, puis ${pct(IS.tauxNormal)})`],
  ["Dividendes", "Sans objet", "Soumis aux cotisations sociales pour la part qui dépasse 10 % du capital (et des comptes courants)", `Prélèvement forfaitaire de ${pct1(PFU)}, sans cotisations sociales`],
  ["Retraite", "Proportionnelle au chiffre d'affaires déclaré", "Régime de base et complémentaire des indépendants", "Régime de base et complémentaire Agirc-Arrco, uniquement sur le salaire versé"],
  ["Assurance chômage", "Non (allocation des travailleurs indépendants possible sous conditions strictes)", "Non (allocation des travailleurs indépendants possible sous conditions strictes)", "Non"],
  ["Responsabilité", "Patrimoine personnel protégé par défaut depuis 2022, sauf faute grave ou garantie donnée", "Limitée aux apports, sauf faute de gestion ou caution personnelle", "Limitée aux apports, sauf faute de gestion ou caution personnelle"],
  ["Comptabilité", "Livre des recettes (et registre des achats en vente), pas de bilan", "Comptabilité complète, bilan et dépôt des comptes", "Comptabilité complète, bilan et dépôt des comptes"],
  ["Création", "Gratuite, en ligne sur le guichet unique", "Statuts, dépôt du capital, annonce légale, immatriculation", "Statuts, dépôt du capital, annonce légale, immatriculation"],
  ["Frais de fonctionnement", "Très faibles", `Comptable, banque, assurance : nous comptons ${fmt(BASE.fraisSociete)} par an`, `Comptable, banque, assurance : nous comptons ${fmt(BASE.fraisSociete)} par an`],
];
const COL = { micro: 1, eurl: 2, sasu: 3 };

function tableauCriteres(a, b) {
  const lignes = CRITERES.map((c) => `          <tr><th scope="row">${c[0]}</th><td data-label="${NOMS_MAJ[a]}">${c[COL[a]]}</td><td data-label="${NOMS_MAJ[b]}">${c[COL[b]]}</td></tr>`).join("\n");
  return `      <div class="tableau-defilant">
      <table class="tableau tableau-criteres">
        <thead><tr><th scope="col">Critère</th><th scope="col">${NOMS_MAJ[a]}</th><th scope="col">${NOMS_MAJ[b]}</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>`;
}

function tableauCA(a, b) {
  const lignes = CA_TABLEAU.map((ca) => {
    const r = simuler(ca);
    const cell = (k) => (r[k].eligible ? mois(r[k].net) : `<span class="hors">hors plafond</span>`);
    const ok = r[a].eligible && r[b].eligible;
    const ecart = r[b].net - r[a].net;
    const gagnant = !ok ? NOMS_MAJ[r[a].eligible ? a : b] : Math.abs(ecart) / 12 < 30 ? "Égalité" : NOMS_MAJ[ecart > 0 ? b : a];
    return `          <tr><th scope="row">${fmt(ca)}</th><td>${cell(a)}</td><td>${cell(b)}</td><td>${gagnant}</td></tr>`;
  }).join("\n");
  return `      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">CA annuel</th><th scope="col">${NOMS_MAJ[a]}</th><th scope="col">${NOMS_MAJ[b]}</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">Net mensuel après cotisations et impôt sur le revenu. Profession libérale non réglementée, célibataire sans autre revenu, ${fmt(BASE.charges)} de frais professionnels par an et ${fmt(BASE.fraisSociete)} de frais de gestion pour une société. « Égalité » : moins de 30 € d'écart par mois.</p>`;
}

function tableauFrais(b) {
  const lignes = FRAIS_TABLEAU.map((ch) => {
    const r = simuler(CA_FRAIS, { charges: ch });
    const ecart = r[b].net - r.micro.net;
    const gagnant = Math.abs(ecart) / 12 < 30 ? "Égalité" : NOMS_MAJ[ecart > 0 ? b : "micro"];
    return `          <tr><th scope="row">${fmt(ch)}</th><td>${mois(r.micro.net)}</td><td>${mois(r[b].net)}</td><td>${gagnant}</td></tr>`;
  }).join("\n");
  return `      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Frais réels / an</th><th scope="col">Micro</th><th scope="col">${NOMS_MAJ[b]}</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>`;
}

const lienSimu = (ca) => `/?ca=${ca}&amp;activite=bnc`;

function liensComparatifs(courant) {
  const tous = COMPARATIFS.map((c) => (c.slug === courant
    ? `<li><span aria-current="page">${c.court}</span></li>`
    : `<li><a href="/statuts/${c.slug}/">${c.court}</a></li>`));
  tous.push(courant === "guide" ? `<li><span aria-current="page">Seuils et cotisations ${ANNEE}</span></li>` : `<li><a href="${GUIDE}">Seuils et cotisations ${ANNEE}</a></li>`);
  tous.push(`<li><a href="/guides/passer-de-micro-entreprise-a-societe/">Passer de micro à société</a></li>`, `<li><a href="/guides/acre/">ACRE ${ANNEE}</a></li>`, `<li><a href="/guides/calculer-son-tjm/">Calculer son TJM</a></li>`);
  return `      <nav class="liens-paliers" aria-label="Comparatifs et guides"><ul>${tous.join("")}</ul></nav>`;
}

const avertissementFin = `      <p class="avertissement petit">Simulation indicative, ne remplace pas un expert-comptable. Hypothèses : année complète, taux ${ANNEE}, sans ACRE, sans TVA, EURL à l'impôt sur les sociétés avec toute la rémunération versée au gérant, président de SASU sans mutuelle ni prévoyance, dividendes au prélèvement forfaitaire (${pct1(PFU)}). Taux vérifiés le ${DATE_MAJ_FR} à partir de service-public.fr et de la loi de finances 2027.</p>`;

// ---------- Contenu propre à chaque comparatif ----------

function contenuMicroSociete(b) {
  const seuil = seuilFrais(CA_FRAIS, "micro", b);
  const r70 = simuler(70000);
  const r100 = simuler(100000);
  const ecart70 = (r70.micro.net - r70[b].net) / 12;
  const enBref = [
    `Sous le plafond (${fmt(bnc.plafondCA)} de chiffre d'affaires en prestation de services), la micro-entreprise laisse presque toujours plus de revenu net quand vos frais sont faibles : à 70 000 € de CA, environ ${fmt(ecart70)} de plus par mois qu'en ${NOMS[b]}.`,
    seuil !== null
      ? `${b === "eurl" ? "L'EURL" : "La SASU"} devient plus intéressante quand vos frais réels sont élevés : à ${fmt(CA_FRAIS)} de CA, dès environ ${fmt(seuil)} de frais par an (${pct(seuil / CA_FRAIS)} du CA), car la micro ne permet pas de les déduire.`
      : `Même avec des frais élevés, la micro reste devant dans notre simulation à ${fmt(CA_FRAIS)} de CA.`,
    `Au-delà du plafond, la micro n'est plus possible au bout de deux années de dépassement : ${ARTICLE[b]} prend le relais (à 100 000 € de CA, ${mois(r100[b].net)} net par mois).`,
    b === "eurl"
      ? "L'EURL coûte plus cher à gérer (comptable, annonce légale), mais vos frais deviennent déductibles et il n'y a plus de plafond de chiffre d'affaires. Le gérant garde une protection sociale d'indépendant, calculée sur sa rémunération."
      : "La SASU offre la meilleure protection sociale (régime général) si vous vous versez un salaire, mais le salaire coûte cher en cotisations. Beaucoup de présidents combinent petit salaire et dividendes.",
  ];
  const quandMicro = `<p>La micro-entreprise convient quand vous démarrez, testez une activité ou facturez avec peu de frais : un consultant ou un développeur qui travaille avec son ordinateur. Les cotisations (${pct1(bnc.cotis + bnc.cfp)} du chiffre d'affaires en profession libérale) sont simples à prévoir, et vous ne payez rien si vous ne facturez rien. La comptabilité se résume à un livre des recettes, et la création est gratuite.</p>
      <p>Sa limite principale : vous ne pouvez pas déduire vos frais réels. L'abattement de 34 % ne sert qu'au calcul de l'impôt, les cotisations sont calculées sur tout le chiffre d'affaires. Autre limite : le plafond de ${fmt(bnc.plafondCA)} par an, soit ${Math.floor(bnc.plafondCA / 500)} jours à 500 € de TJM.</p>`;
  const quandSociete = b === "eurl"
    ? `<p>L'EURL convient quand vos frais sont importants (matériel, local, sous-traitance, déplacements), quand vous dépassez durablement le plafond de la micro, ou quand vous voulez laisser de l'argent dans la société pour investir. Le gérant reste travailleur non salarié : ses cotisations représentent environ ${pct(ratioTNS)} de sa rémunération nette, moins que pour un salarié.</p>
      <p>Attention à deux points. Le gérant paie des cotisations minimales (environ ${fmt(minimumTNS)} par an) même sans se rémunérer. Et en EURL à l'impôt sur les sociétés, les dividendes au-delà de 10 % du capital sont soumis aux cotisations sociales : se verser des dividendes plutôt qu'une rémunération n'est donc pas avantageux, sauf avec un capital élevé.</p>`
    : `<p>La SASU convient quand vos frais sont importants, quand vous dépassez durablement le plafond de la micro, ou quand vous voulez la protection sociale d'un salarié (retraite complémentaire Agirc-Arrco, prévoyance possible). Elle est aussi la plus souple pour se rémunérer : un salaire, des dividendes, ou les deux.</p>
      <p>Le salaire du président coûte cher : environ ${pct(ratioSalaire)} de cotisations en plus du salaire net. C'est pourquoi beaucoup de présidents se versent un salaire modeste puis des dividendes, taxés à ${pct1(PFU)} sans cotisations sociales. En contrepartie, les dividendes ne donnent aucun droit à la retraite. Et le président de SASU n'a pas droit au chômage.</p>`;
  const faq = [
    [`Micro-entreprise ou ${NOMS[b]} : quel statut rapporte le plus ?`,
      `Avec peu de frais et un chiffre d'affaires sous ${fmt(bnc.plafondCA)}, la micro-entreprise laisse généralement plus de revenu net. ${b === "eurl" ? "L'EURL" : "La SASU"} devient plus intéressante quand les frais réels dépassent environ ${seuil !== null ? pct(seuil / CA_FRAIS) : "un tiers"} du chiffre d'affaires, ou quand on dépasse le plafond de la micro.`],
    [`Quand passer de la micro-entreprise à ${ARTICLE[b]} ?`,
      `Quand votre chiffre d'affaires dépasse le plafond de la micro (${fmt(bnc.plafondCA)} en prestation de services) deux années de suite, la micro prend fin au 1er janvier suivant. Il est souvent judicieux d'anticiper dès la première année de dépassement, ou dès que vos frais réels deviennent importants.`],
    [`Peut-on passer de micro-entrepreneur à ${NOMS[b]} sans arrêter son activité ?`,
      `Oui. Il faut créer la société (statuts, dépôt du capital, annonce légale, immatriculation), puis cesser la micro-entreprise. Les clients et les contrats peuvent être repris par la société. Faites-vous accompagner par un expert-comptable pour la transition.`],
    [`Quelle protection sociale en micro-entreprise et en ${NOMS[b]} ?`,
      b === "eurl"
        ? "Les deux relèvent de la sécurité sociale des indépendants : indemnités journalières, retraite de base et complémentaire. En micro, les droits dépendent du chiffre d'affaires ; en EURL, de la rémunération du gérant. Aucun des deux n'ouvre droit au chômage classique."
        : "Le micro-entrepreneur relève de la sécurité sociale des indépendants. Le président de SASU relève du régime général des salariés, avec une meilleure retraite complémentaire, mais seulement s'il se verse un salaire. Aucun des deux n'a droit au chômage classique."],
  ];
  return { enBref, quandMicro, quandSociete, faq, seuil };
}

const COMPARATIFS = [
  {
    slug: "micro-entreprise-ou-eurl", a: "micro", b: "eurl", court: "Micro ou EURL",
    titre: `Micro-entreprise ou EURL en ${ANNEE} : le comparatif chiffré`,
    h1: `Micro-entreprise ou EURL : quel statut choisir en ${ANNEE}&nbsp;?`,
  },
  {
    slug: "micro-entreprise-ou-sasu", a: "micro", b: "sasu", court: "Micro ou SASU",
    titre: `Micro-entreprise ou SASU en ${ANNEE} : le comparatif chiffré`,
    h1: `Micro-entreprise ou SASU : quel statut choisir en ${ANNEE}&nbsp;?`,
  },
  {
    slug: "eurl-ou-sasu", a: "eurl", b: "sasu", court: "EURL ou SASU",
    titre: `SASU ou EURL en ${ANNEE} : que choisir en freelance ?`,
    h1: `EURL ou SASU : quel statut choisir en ${ANNEE}&nbsp;?`,
  },
];

function pageMicroSociete(c) {
  const { b } = c;
  const x = contenuMicroSociete(b);
  const chemin = `/statuts/${c.slug}/`;
  const r50 = simuler(50000);
  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/statuts/">Comparer les statuts</a> › ${c.court}</nav>
    <section class="intro">
      <h1>${c.h1}</h1>
      <p class="chapo">Revenu net, cotisations, frais, protection sociale, formalités : ce qui change vraiment entre la micro-entreprise et ${ARTICLE[b]} pour un freelance. À 50 000 € de chiffre d'affaires, il vous reste environ ${mois(r50.micro.net)} par mois en micro contre ${mois(r50[b].net)} en ${NOMS[b]}.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>

    <section class="carte texte-seo">
      <h2>En bref</h2>
      <ul class="en-bref">
${x.enBref.map((t) => `        <li>${t}</li>`).join("\n")}
      </ul>
      <p><a class="bouton" href="${lienSimu(60000)}">Comparer avec mes chiffres</a></p>
    </section>

    <section class="carte">
      <h2>Revenu net mensuel selon le chiffre d'affaires</h2>
${tableauCA("micro", b)}
    </section>

    <section class="carte">
      <h2>Le point de bascule : vos frais réels</h2>
      <p>En micro-entreprise, les cotisations sont calculées sur le chiffre d'affaires, sans déduire vos dépenses. En société, elles portent sur le bénéfice. Plus vos frais sont élevés, plus ${ARTICLE[b]} devient intéressante. Exemple à ${fmt(CA_FRAIS)} de chiffre d'affaires :</p>
${tableauFrais(b)}
      ${x.seuil !== null ? `<p>Dans cet exemple, ${ARTICLE[b]} passe devant à partir d'environ <strong>${fmt(x.seuil)} de frais par an</strong>, soit ${pct(x.seuil / CA_FRAIS)} du chiffre d'affaires.</p>` : ""}
    </section>

    <section class="carte">
      <h2>Comparatif point par point</h2>
${tableauCriteres("micro", b)}
    </section>

    <section class="carte texte-seo">
      <h2>Quand choisir la micro-entreprise</h2>
      ${x.quandMicro}
      <h2>Quand choisir ${b === "eurl" ? "l'EURL" : "la SASU"}</h2>
      ${x.quandSociete}
      <p>Pour voir le résultat à votre TJM, consultez par exemple <a href="${cheminPalier(400)}">TJM 400 € en net</a> ou <a href="${cheminPalier(600)}">TJM 600 € en net</a>, ou le <a href="/tjm/">tableau de tous les TJM</a>.</p>
    </section>

${blocAffiliation("creation-societe")}
${blocAffiliation("banque-pro")}
${blocAffiliation("comptable-en-ligne")}

    <section class="carte texte-seo">
      <h2>Questions fréquentes</h2>
${x.faq.map(([q, a]) => `      <h3>${q}</h3>\n      <p>${a}</p>`).join("\n")}
    </section>

    <section class="carte texte-seo">
      <h2>Autres comparatifs</h2>
${liensComparatifs(c.slug)}
${avertissementFin}
    </section>`;
  return {
    chemin,
    html: page({
      titre: c.titre,
      description: texteBrut(`Micro-entreprise ou ${NOMS[b]} : revenu net selon votre chiffre d'affaires et vos frais, protection sociale et formalités. Comparatif chiffré ${ANNEE}.`),
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Comparer les statuts", "/statuts/"], [c.court, chemin]]), faqJsonLd(x.faq)],
      corps,
    }),
  };
}

function pageEurlSasu(c) {
  const chemin = `/statuts/${c.slug}/`;
  const bascule = seuilCA("eurl", "sasu");
  const r60 = simuler(60000);
  const r120 = simuler(120000);
  const ecart60 = (r60.eurl.net - r60.sasu.net) / 12;
  let avantageEURL = null;
  for (let ca = 30000; ca <= 300000; ca += 5000) {
    const r = simuler(ca);
    if ((r.eurl.net - r.sasu.net) / 12 >= 30) avantageEURL = ca; else break;
  }
  const enBref = [
    `${avantageEURL ? `Jusqu'à environ ${fmt(avantageEURL)}` : "Aux petits niveaux"} de chiffre d'affaires, l'EURL laisse un peu plus de revenu net : à 60 000 €, environ ${fmt(ecart60)} de plus par mois qu'en SASU, car les cotisations d'indépendant sont moins chères que celles d'un salarié.`,
    bascule
      ? `Au-delà d'environ ${fmt(bascule)} de chiffre d'affaires, la SASU prend l'avantage grâce aux dividendes, taxés à ${pct1(PFU)} sans cotisations sociales.`
      : "Entre les deux, l'écart reste faible dans notre simulation : c'est la protection sociale et la façon de se rémunérer qui doivent guider le choix.",
    `Entre les deux, les résultats sont proches : à 120 000 € de CA, ${mois(r120.eurl.net)} par mois en EURL contre ${mois(r120.sasu.net)} en SASU.`,
    "La SASU protège mieux (régime général) mais seulement sur le salaire versé ; l'EURL coûte moins cher en cotisations et ouvre des droits sur toute la rémunération.",
  ];
  // Lecture « freelance » : revenu net mensuel par TJM, sur 200 jours facturés (hypothèse des pages TJM).
  const JOURS_FREELANCE = 200;
  const lignesFreelance = [300, 400, 500, 600, 700, 800, 900, 1000].map((tjm) => {
    const r = simuler(tjm * JOURS_FREELANCE);
    const ecart = (r.sasu.net - r.eurl.net) / 12;
    const gagnant = Math.abs(ecart) < 30 ? "Égalité" : ecart > 0 ? "SASU" : "EURL";
    return { tjm, r, ecart, gagnant };
  });
  const tjmBascule = lignesFreelance.find((l) => l.gagnant === "SASU")?.tjm;
  const freelanceResume = tjmBascule
    ? `l'EURL laisse autant ou plus de revenu net jusqu'à un TJM d'environ ${nb(lignesFreelance[lignesFreelance.findIndex((l) => l.tjm === tjmBascule) - 1]?.tjm ?? tjmBascule)} €, et la SASU prend l'avantage à partir d'environ ${nb(tjmBascule)} € par jour`
    : `l'EURL laisse au moins autant de revenu net que la SASU pour tous les TJM de ${nb(lignesFreelance[0].tjm)} à ${nb(lignesFreelance.at(-1).tjm)} €`;
  const tableauFreelance = `      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">TJM</th><th scope="col">EURL (net/mois)</th><th scope="col">SASU (net/mois)</th><th scope="col">Avantage</th></tr></thead>
        <tbody>
${lignesFreelance.map((l) => `          <tr><th scope="row"><a href="${cheminPalier(l.tjm)}">${nb(l.tjm)}&nbsp;€</a></th><td data-label="EURL">${mois(l.r.eurl.net)}</td><td data-label="SASU">${mois(l.r.sasu.net)}</td><td data-label="Avantage">${l.gagnant}</td></tr>`).join("\n")}
        </tbody>
      </table>
      </div>`;

  const faq = [
    ["EURL ou SASU : quel statut rapporte le plus ?",
      `Dans notre simulation, l'EURL laisse un peu plus de revenu net aux chiffres d'affaires modestes, et la SASU devient plus intéressante aux chiffres d'affaires élevés${bascule ? ` (au-delà d'environ ${fmt(bascule)})` : ""}, grâce aux dividendes. Entre les deux, l'écart est faible.`],
    ["Pourquoi les dividendes sont-ils plus intéressants en SASU qu'en EURL ?",
      `En SASU, les dividendes ne supportent que le prélèvement forfaitaire de ${pct1(PFU)} (12,8 % d'impôt et 18,6 % de prélèvements sociaux). En EURL, la part des dividendes qui dépasse 10 % du capital social est soumise aux cotisations sociales des indépendants, comme une rémunération.`],
    ["Quel statut offre la meilleure protection sociale ?",
      "Le président de SASU relève du régime général (comme un salarié, sans chômage) : meilleure retraite complémentaire et prévoyance, mais uniquement sur le salaire versé. Le gérant d'EURL relève de la sécurité sociale des indépendants, avec des droits calculés sur toute sa rémunération et des cotisations minimales même sans revenu."],
    ["SASU ou EURL pour un freelance : que choisir selon son TJM ?",
      `Sur 200 jours facturés par an, ${freelanceResume}. Le choix dépend donc surtout de votre TJM, de votre besoin de protection sociale et de votre envie de vous verser des dividendes.`],
    ["Peut-on passer d'une EURL à une SASU ?",
      "Oui, en transformant la société (changement de forme juridique) : nouveaux statuts, décision de l'associé unique, annonce légale et formalités au greffe. Le coût et les conséquences fiscales sont à vérifier avec un expert-comptable."],
  ];
  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/statuts/">Comparer les statuts</a> › ${c.court}</nav>
    <section class="intro">
      <h1>${c.h1}</h1>
      <p class="chapo">Deux sociétés à associé unique, deux régimes sociaux opposés. Revenu net, cotisations, dividendes, protection sociale : ce qui change entre l'EURL et la SASU pour un freelance qui dépasse la micro-entreprise.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>

    <section class="carte texte-seo">
      <h2>En bref</h2>
      <ul class="en-bref">
${enBref.map((t) => `        <li>${t}</li>`).join("\n")}
      </ul>
      <p><a class="bouton" href="${lienSimu(100000)}">Comparer avec mes chiffres</a></p>
    </section>

    <section class="carte">
      <h2>Revenu net mensuel selon le chiffre d'affaires</h2>
${tableauCA("eurl", "sasu")}
      <p class="note">EURL à l'impôt sur les sociétés, tout le bénéfice versé en rémunération au gérant. SASU : meilleure répartition entre salaire et dividendes trouvée par le simulateur.</p>
    </section>

    <section class="carte">
      <h2>SASU ou EURL pour un freelance : la réponse selon votre TJM</h2>
      <p>Un freelance raisonne en tarif journalier plutôt qu'en chiffre d'affaires. Sur ${JOURS_FREELANCE} jours facturés par an, ${freelanceResume}.</p>
${tableauFreelance}
      <p class="note">« Égalité » : moins de 30 € d'écart par mois. Mêmes hypothèses que le tableau précédent ; cliquez sur un TJM pour le détail, ou faites varier le nombre de jours dans le simulateur.</p>
      <p>Trois questions à se poser en plus du chiffre : avez-vous des droits au chômage à préserver au démarrage (souvent plus simple en SASU sans salaire) ? Voulez-vous cotiser sur toute votre rémunération pour la retraite (EURL) ? Comptez-vous laisser de la trésorerie dans la société ou vous verser des dividendes (avantage SASU) ?</p>
    </section>

    <section class="carte">
      <h2>Comparatif point par point</h2>
${tableauCriteres("eurl", "sasu")}
    </section>

    <section class="carte texte-seo">
      <h2>Quand choisir l'EURL</h2>
      <p>L'EURL convient si vous voulez vous verser l'essentiel du bénéfice en rémunération et payer le moins de cotisations possible pour cela : environ ${pct(ratioTNS)} de la rémunération nette, contre environ ${pct(ratioSalaire)} pour un salaire de président de SASU. Chaque euro versé ouvre des droits à la retraite et aux indemnités journalières.</p>
      <p>Points d'attention : des cotisations minimales d'environ ${fmt(minimumTNS)} par an sont dues même sans rémunération, et les dividendes au-delà de 10 % du capital sont soumis aux cotisations sociales. Par défaut, l'EURL dont l'associé est une personne physique est à l'impôt sur le revenu : l'impôt sur les sociétés, retenu dans notre simulation, se choisit sur option.</p>
      <h2>Quand choisir la SASU</h2>
      <p>La SASU convient si vous dégagez un bénéfice élevé et voulez vous rémunérer en partie en dividendes, si vous voulez la protection sociale d'un salarié, ou si vous prévoyez d'accueillir des associés (la transformation en SAS est simple). Si vous quittez un emploi salarié, elle permet souvent de conserver vos allocations chômage au démarrage, tant que vous ne vous versez pas de salaire (à vérifier auprès de France Travail).</p>
      <p>Points d'attention : le salaire du président coûte cher en cotisations, et sans salaire il ne valide aucun trimestre de retraite. Les dividendes, eux, ne donnent aucun droit social.</p>
      <p>Pour voir le résultat à votre TJM, consultez par exemple <a href="${cheminPalier(600)}">TJM 600 € en net</a> ou <a href="${cheminPalier(800)}">TJM 800 € en net</a>, ou le <a href="/tjm/">tableau de tous les TJM</a>.</p>
    </section>

${blocAffiliation("creation-societe")}
${blocAffiliation("banque-pro")}
${blocAffiliation("comptable-en-ligne")}

    <section class="carte texte-seo">
      <h2>Questions fréquentes</h2>
${faq.map(([q, a]) => `      <h3>${q}</h3>\n      <p>${a}</p>`).join("\n")}
    </section>

    <section class="carte texte-seo">
      <h2>Autres comparatifs</h2>
${liensComparatifs(c.slug)}
${avertissementFin}
    </section>`;
  return {
    chemin,
    html: page({
      titre: c.titre,
      description: `SASU ou EURL en freelance ? Revenu net de 30 000 à 200 000 € de chiffre d'affaires, cotisations, dividendes et protection sociale, chiffres ${ANNEE}.`,
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Comparer les statuts", "/statuts/"], [c.court, chemin]]), faqJsonLd(faq)],
      corps,
    }),
  };
}

function pageIndexStatuts() {
  const chemin = "/statuts/";
  const lignes = CA_TABLEAU.map((ca) => {
    const r = simuler(ca);
    const ordre = ["micro", "eurl", "sasu"].filter((k) => r[k].eligible).sort((x, y) => r[y].net - r[x].net);
    const cell = (k) => (r[k].eligible ? mois(r[k].net) : `<span class="hors">hors plafond</span>`);
    return `          <tr><th scope="row"><a href="${lienSimu(ca)}">${fmt(ca)}</a></th><td>${cell("micro")}</td><td>${cell("eurl")}</td><td>${cell("sasu")}</td><td>${NOMS_MAJ[ordre[0]]}</td></tr>`;
  }).join("\n");
  const cartes = COMPARATIFS.map((c) => `        <li><a href="/statuts/${c.slug}/"><strong>${c.court}</strong></a> : ${c.slug === "eurl-ou-sasu" ? "deux sociétés, deux régimes sociaux, et le rôle des dividendes." : `quand la société devient plus intéressante que la micro, selon le chiffre d'affaires et les frais.`}</li>`).join("\n");
  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › Comparer les statuts</nav>
    <section class="intro">
      <h1>Micro-entreprise, EURL ou SASU : quel statut choisir en ${ANNEE}&nbsp;?</h1>
      <p class="chapo">Le bon statut dépend de votre chiffre d'affaires, de vos frais et de la protection sociale que vous voulez. Nos comparatifs chiffrés vous aident à y voir clair avant d'en parler à un expert-comptable.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>
    <section class="carte texte-seo">
      <h2>Nos comparatifs</h2>
      <ul class="en-bref">
${cartes}
        <li><a href="${GUIDE}"><strong>Seuils et cotisations ${ANNEE}</strong></a> : plafonds de la micro, franchise de TVA, taux de cotisations et barème de l'impôt.</li>
      </ul>
    </section>
    <section class="carte">
      <h2>Net mensuel selon le chiffre d'affaires et le statut</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">CA annuel</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">Net après cotisations et impôt sur le revenu. Profession libérale non réglementée, célibataire sans autre revenu, ${fmt(BASE.charges)} de frais professionnels par an et ${fmt(BASE.fraisSociete)} de frais de gestion pour une société.</p>
      <p><a class="bouton" href="/">Simuler avec mes chiffres</a></p>
    </section>
    <section class="carte">
      <h2>Les trois statuts en un coup d'œil</h2>
      <div class="tableau-defilant">
      <table class="tableau tableau-criteres">
        <thead><tr><th scope="col">Critère</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th></tr></thead>
        <tbody>
${CRITERES.map((c) => `          <tr><th scope="row">${c[0]}</th><td data-label="Micro">${c[1]}</td><td data-label="EURL">${c[2]}</td><td data-label="SASU">${c[3]}</td></tr>`).join("\n")}
        </tbody>
      </table>
      </div>
${avertissementFin}
    </section>`;
  return {
    chemin,
    html: page({
      titre: `Quel statut en freelance ? Micro, EURL ou SASU en ${ANNEE}`,
      description: `Micro-entreprise, EURL ou SASU : le revenu net de chaque statut selon votre chiffre d'affaires, avec cotisations, frais et protection sociale en ${ANNEE}.`,
      chemin,
      type: "CollectionPage",
      jsonld: [filAriane([["Accueil", "/"], ["Comparer les statuts", chemin]])],
      corps,
    }),
  };
}

// ---------- Guide des seuils et cotisations ----------

function pageGuide() {
  const chemin = GUIDE;
  const acts = MICRO.activites;
  const lignesMicro = [
    ["Vente de marchandises (BIC)", acts.bicVente],
    ["Prestations de services commerciales ou artisanales (BIC)", acts.bicServices],
    ["Profession libérale non réglementée (BNC, SSI)", acts.bnc],
    ["Profession libérale réglementée (Cipav)", acts.cipav],
  ].map(([nom, a]) => `          <tr><th scope="row">${nom}</th><td>${pct1(a.cotis)}</td><td>${pct1(a.cfp)}</td><td>${pct1(a.vl)}</td><td>${pct(a.abattement)}</td><td>${fmt(a.plafondCA)}</td></tr>`).join("\n");

  const tranches = [];
  let bas = 0;
  for (const [haut, taux] of IR.tranches) {
    tranches.push(`          <tr><th scope="row">${haut === Infinity ? `Au-delà de ${fmt(bas)}` : `De ${fmt(bas === 0 ? 0 : bas + 1)} à ${fmt(haut)}`}</th><td>${pct(taux)}</td></tr>`);
    bas = haut;
  }

  const lignesTNS = [
    ["Maladie-maternité", `De 0 % à ${pct1(TNS.maladie.at(-1)[1])} selon le revenu (taux progressif)`],
    ["Indemnités journalières", `${pct1(TNS.indemnitesJournalieres.taux)}`],
    ["Retraite de base", `${pct1(TNS.retraiteBase.tauxPlafonne + TNS.retraiteBase.tauxDeplafonne)} jusqu'au PASS, puis ${pct1(TNS.retraiteBase.tauxDeplafonne)} au-delà`],
    ["Retraite complémentaire", `${pct1(TNS.retraiteComplementaire.t1)} jusqu'au PASS, ${pct1(TNS.retraiteComplementaire.t2)} jusqu'à 4 PASS`],
    ["Invalidité-décès", `${pct1(TNS.invaliditeDeces.taux)} jusqu'au PASS`],
    ["Allocations familiales", `De 0 % à ${pct1(TNS.allocationsFamiliales.taux)} (à partir de 110 % du PASS)`],
    ["CSG-CRDS", `${pct1(TNS.csgDeductible + TNS.csgNonDeductible + TNS.crds)}`],
  ].map(([n, t]) => `          <tr><th scope="row">${n}</th><td>${t}</td></tr>`).join("\n");

  const faq = [
    [`Quel est le plafond de la micro-entreprise en ${ANNEE} ?`,
      `${fmt(acts.bnc.plafondCA)} de chiffre d'affaires hors taxes par an pour les prestations de services et les professions libérales, et ${fmt(acts.bicVente.plafondCA)} pour la vente de marchandises et l'hébergement (hors meublés de tourisme). En activité mixte, le total ne doit pas dépasser ${fmt(acts.bicVente.plafondCA)}, dont ${fmt(acts.bnc.plafondCA)} au maximum pour les services.`],
    ["Que se passe-t-il si je dépasse le plafond de la micro-entreprise ?",
      "Un premier dépassement est toléré : vous restez micro-entrepreneur l'année suivante. Si vous dépassez deux années consécutives, vous basculez au régime réel au 1er janvier de l'année suivante. Votre entreprise individuelle continue, mais avec une comptabilité complète."],
    [`Quel est le seuil de TVA en ${ANNEE} ?`,
      `La franchise en base de TVA s'applique jusqu'à ${fmt(MICRO.franchiseTVA.services)} de chiffre d'affaires pour les prestations de services et ${fmt(MICRO.franchiseTVA.vente)} pour la vente. Si vous dépassez le seuil majoré (${fmt(MICRO.franchiseTVA.servicesMajore)} pour les services, ${fmt(MICRO.franchiseTVA.venteMajore)} pour la vente), vous devez facturer la TVA immédiatement.`],
    [`Quel est le taux de cotisations d'un micro-entrepreneur en ${ANNEE} ?`,
      `${pct1(acts.bnc.cotis)} du chiffre d'affaires pour une profession libérale non réglementée, ${pct1(acts.cipav.cotis)} pour une profession réglementée relevant de la Cipav, ${pct1(acts.bicServices.cotis)} pour les prestations de services commerciales ou artisanales et ${pct1(acts.bicVente.cotis)} pour la vente de marchandises. Il faut y ajouter la contribution à la formation professionnelle (0,1 % à 0,3 %).`],
  ];

  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/guides/">Guides</a> › Seuils et cotisations ${ANNEE}</nav>
    <section class="intro">
      <h1>Seuils et cotisations ${ANNEE} : les chiffres clés du freelance</h1>
      <p class="chapo">Plafonds de la micro-entreprise, franchise de TVA, taux de cotisations, impôt sur les sociétés, dividendes et barème de l'impôt sur le revenu : tous les chiffres ${ANNEE} utiles pour choisir et gérer son statut, au même endroit.</p>
      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>
    </section>

    <section class="carte">
      <h2>Les chiffres clés ${ANNEE}</h2>
      <div class="tableau-defilant">
      <table class="tableau tableau-criteres tableau-cles">
        <tbody>
          <tr><th scope="row">Plafond micro : services et professions libérales</th><td>${fmt(acts.bnc.plafondCA)}</td></tr>
          <tr><th scope="row">Plafond micro : vente de marchandises</th><td>${fmt(acts.bicVente.plafondCA)}</td></tr>
          <tr><th scope="row">Franchise de TVA : services (seuil majoré)</th><td>${fmt(MICRO.franchiseTVA.services)} (${fmt(MICRO.franchiseTVA.servicesMajore)})</td></tr>
          <tr><th scope="row">Franchise de TVA : vente (seuil majoré)</th><td>${fmt(MICRO.franchiseTVA.vente)} (${fmt(MICRO.franchiseTVA.venteMajore)})</td></tr>
          <tr><th scope="row">Plafond annuel de la Sécurité sociale (PASS)</th><td>${fmt(PASS)}</td></tr>
          <tr><th scope="row">Impôt sur les sociétés</th><td>${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)}, ${pct(IS.tauxNormal)} au-delà</td></tr>
          <tr><th scope="row">Prélèvement forfaitaire sur les dividendes</th><td>${pct1(PFU)} (${pct1(DIVIDENDES.pfuIR)} d'impôt + ${pct1(DIVIDENDES.prelevementsSociaux)} de prélèvements sociaux)</td></tr>
        </tbody>
      </table>
      </div>
    </section>

    <section class="carte texte-seo">
      <h2>Micro-entreprise : plafonds et dépassement</h2>
      <p>Pour rester micro-entrepreneur, votre chiffre d'affaires annuel hors taxes ne doit pas dépasser ${fmt(acts.bnc.plafondCA)} pour les prestations de services et les professions libérales, ou ${fmt(acts.bicVente.plafondCA)} pour la vente de marchandises. En activité mixte, le total est plafonné à ${fmt(acts.bicVente.plafondCA)}, dont ${fmt(acts.bnc.plafondCA)} au maximum de services.</p>
      <p>Un premier dépassement ne fait pas perdre le régime : vous restez micro-entrepreneur l'année suivante. Après <strong>deux années consécutives</strong> de dépassement, vous passez au régime réel au 1er janvier suivant. C'est souvent le bon moment pour comparer avec une société : voir <a href="/statuts/micro-entreprise-ou-eurl/">micro-entreprise ou EURL</a> et <a href="/statuts/micro-entreprise-ou-sasu/">micro-entreprise ou SASU</a>.</p>
      <p>Autre seuil à connaître : au-delà de 10 000 € de chiffre d'affaires deux années de suite, un compte bancaire dédié à l'activité devient obligatoire.</p>
    </section>

    <section class="carte">
      <h2>Micro-entreprise : taux de cotisations ${ANNEE}</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Activité</th><th scope="col">Cotisations</th><th scope="col">Formation (CFP)</th><th scope="col">Versement libératoire</th><th scope="col">Abattement impôt</th><th scope="col">Plafond CA</th></tr></thead>
        <tbody>
${lignesMicro}
        </tbody>
      </table>
      </div>
      <p class="note">Taux en pourcentage du chiffre d'affaires encaissé. La CFP est de 0,3 % pour les artisans. Le versement libératoire de l'impôt est une option réservée aux foyers dont le revenu fiscal de référence ne dépasse pas un certain seuil. L'abattement forfaitaire pour l'impôt est d'au moins ${fmt(MICRO.abattementMinimum)}.</p>
    </section>

    <section class="carte texte-seo">
      <h2>TVA : la franchise en base</h2>
      <p>Tant que votre chiffre d'affaires reste sous ${fmt(MICRO.franchiseTVA.services)} (services) ou ${fmt(MICRO.franchiseTVA.vente)} (vente), vous pouvez ne pas facturer la TVA, quel que soit votre statut. Vos factures portent alors une mention de franchise. La référence change en 2027 avec le code des impositions sur les biens et services (CIBS), mais l'ancienne mention « TVA non applicable, art. 293 B du CGI » reste acceptée toute l'année 2027.</p>
      <p>Si vous dépassez ce seuil sans dépasser le seuil majoré (${fmt(MICRO.franchiseTVA.servicesMajore)} pour les services, ${fmt(MICRO.franchiseTVA.venteMajore)} pour la vente), vous facturez la TVA à partir du 1er janvier suivant. Si vous dépassez le seuil majoré, vous la facturez dès le jour du dépassement. Pour un TJM de 500 €, le seuil de ${fmt(MICRO.franchiseTVA.services)} est atteint au bout de ${Math.floor(MICRO.franchiseTVA.services / 500)} jours facturés.</p>
    </section>

    <section class="carte">
      <h2>EURL : cotisations du gérant (travailleur non salarié)</h2>
      <p>Depuis la réforme applicable aux revenus 2025, les cotisations des indépendants sont calculées sur une assiette unique : la rémunération et les cotisations obligatoires, diminuées d'un abattement de ${pct(TNS.abattement)} (entre ${fmt(TNS.abattementPlancher)} et ${fmt(TNS.abattementPlafond)}).</p>
      <div class="tableau-defilant">
      <table class="tableau tableau-criteres tableau-cles">
        <thead><tr><th scope="col">Cotisation</th><th scope="col">Taux ${ANNEE}</th></tr></thead>
        <tbody>
${lignesTNS}
        </tbody>
      </table>
      </div>
      <p class="note">Au total, les cotisations représentent environ ${pct(ratioTNS)} de la rémunération nette du gérant. Même sans rémunération, des cotisations minimales d'environ ${fmt(minimumTNS)} par an sont dues.</p>
    </section>

    <section class="carte texte-seo">
      <h2>SASU : cotisations du président (assimilé salarié)</h2>
      <p>Le président de SASU cotise comme un salarié, sans assurance chômage. Pour ${fmt(sal.brut)} de salaire brut par an, la société paie ${fmt(sal.cout)} au total et le président touche ${fmt(sal.net)} net : les cotisations représentent environ ${pct(ratioSalaire)} du salaire net. Sans salaire, aucune cotisation n'est due, mais aucun droit n'est acquis.</p>
      <p>Les dividendes de SASU ne supportent pas de cotisations sociales, seulement le prélèvement forfaitaire de ${pct1(PFU)}. Le bénéfice est d'abord soumis à l'impôt sur les sociétés : ${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)}, puis ${pct(IS.tauxNormal)}.</p>
    </section>

    <section class="carte">
      <h2>Barème de l'impôt sur le revenu ${ANNEE}</h2>
      <p>Barème appliqué en ${ANNEE} aux revenus de ${ANNEE - 1}, par part de quotient familial :</p>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Revenu imposable par part</th><th scope="col">Taux</th></tr></thead>
        <tbody>
${tranches.join("\n")}
        </tbody>
      </table>
      </div>
    </section>

${blocAffiliation("logiciel-facturation")}
${blocAffiliation("banque-pro")}

    <section class="carte texte-seo">
      <h2>Questions fréquentes</h2>
${faq.map(([q, a]) => `      <h3>${q}</h3>\n      <p>${a}</p>`).join("\n")}
    </section>

    <section class="carte texte-seo">
      <h2>Sources officielles</h2>
      <ul>
${SOURCES.map((s) => `        <li><a href="${s.url}" rel="noopener">${s.label}</a></li>`).join("\n")}
        <li><a href="https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprise-que-se-passe-t-il-quand-le-seuil-de-chiffre-daffaires-est-depasse" rel="noopener">Dépassement des seuils de la micro-entreprise (economie.gouv.fr)</a></li>
      </ul>
      <h2>Comparer les statuts</h2>
${liensComparatifs("guide")}
${avertissementFin}
    </section>`;
  return {
    chemin,
    html: page({
      titre: texteBrut(`Seuils ${ANNEE} du freelance : plafond micro, TVA, cotisations`),
      description: texteBrut(`Plafonds de la micro-entreprise (${fmt(acts.bnc.plafondCA)} et ${fmt(acts.bicVente.plafondCA)}), franchise de TVA, taux de cotisations et barème de l'impôt : les chiffres ${ANNEE}.`),
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Guides", "/guides/"], [`Seuils et cotisations ${ANNEE}`, chemin]]), faqJsonLd(faq)],
      corps,
    }),
  };
}

/** Écrit les pages /statuts/ et /guides/ et renvoie leurs chemins (pour le sitemap). */
export function genererPagesStatuts(ecrire) {
  const pages = [
    pageIndexStatuts(),
    ...COMPARATIFS.map((c) => (c.a === "micro" ? pageMicroSociete(c) : pageEurlSasu(c))),
    pageGuide(),
  ];
  for (const p of pages) ecrire(`${p.chemin.slice(1)}index.html`, p.html);
  return pages.map((p) => p.chemin);
}
