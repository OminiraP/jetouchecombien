// Guides pratiques (dossier /guides/) : sommaire, ACRE, passage de la micro à la société, calcul du TJM.
// Le guide des seuils et cotisations est produit par generer-pages-statuts.js.
// Ne pas lancer directement : utiliser node scripts/generer-site.js (régénère tout le site et le sitemap).
import { simulerTout, fmt } from "../assets/js/moteur.js";
import { ANNEE, PASS, MICRO, IS } from "../assets/js/taux-2026.js";
import { page, filAriane, faqJsonLd, blocAffiliation, nb, mois, pct, pct1, texteBrut, DATE_MAJ_FR, ICONE_ATTENTION } from "./gabarit.js";
import { PALIERS, cheminPalier } from "./generer-pages-tjm.js";

const BASE = { activite: "bnc", charges: 1500, fraisSociete: 2000, parts: 1, couple: false, autresRevenus: 0 };
const NOMS_MAJ = { micro: "Micro-entreprise", eurl: "EURL", sasu: "SASU" };
const simuler = (ca, extra = {}) => simulerTout({ ...BASE, ...extra, ca });

export const GUIDES = {
  sommaire: "/guides/",
  seuils: `/guides/seuils-cotisations-${ANNEE}/`,
  acre: `/guides/acre-${ANNEE}/`,
  societe: "/guides/passer-de-micro-entreprise-a-societe/",
  tjm: "/guides/calculer-son-tjm/",
};

const LISTE = [
  [GUIDES.tjm, "Calculer son TJM", "le tarif journalier à demander pour toucher le salaire que vous visez."],
  [GUIDES.acre, `ACRE ${ANNEE}`, "qui y a encore droit, ce que l'aide fait gagner et comment la demander à temps."],
  [GUIDES.societe, "Passer de micro-entreprise à société", "quand franchir le pas, et les étapes pour passer en EURL ou en SASU."],
  [GUIDES.seuils, `Seuils et cotisations ${ANNEE}`, "plafonds de la micro, franchise de TVA, taux de cotisations et barème de l'impôt."],
];

function liensGuides(courant) {
  const items = LISTE.map(([url, nom]) => (url === courant
    ? `<li><span aria-current="page">${nom}</span></li>`
    : `<li><a href="${url}">${nom}</a></li>`));
  items.push(`<li><a href="/statuts/">Comparer les statuts</a></li>`);
  return `      <nav class="liens-paliers" aria-label="Guides"><ul>${items.join("")}</ul></nav>`;
}

const ariane = (nom) => `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="${GUIDES.sommaire}">Guides</a> › ${nom}</nav>`;
const avertissementHaut = `      <p class="avertissement" role="note">${ICONE_ATTENTION} Simulation indicative, ne remplace pas un expert-comptable.</p>`;
const avertissementFin = (hypotheses) => `      <p class="avertissement petit">Simulation indicative, ne remplace pas un expert-comptable. ${hypotheses}Taux vérifiés le ${DATE_MAJ_FR} sur urssaf.fr, service-public.fr et impots.gouv.fr.</p>`;
const blocFaq = (faq) => `    <section class="carte texte-seo">
      <h2>Questions fréquentes</h2>
${faq.map(([q, a]) => `      <h3>${q}</h3>\n      <p>${a}</p>`).join("\n")}
    </section>`;
const blocSources = (sources) => `      <h2>Sources officielles</h2>
      <ul>
${sources.map(([label, url]) => `        <li><a href="${url}" rel="noopener">${label}</a></li>`).join("\n")}
      </ul>`;

const HYP_STD = `Profession libérale non réglementée, célibataire sans autre revenu, ${nb(BASE.charges)} € de frais professionnels par an, ${nb(BASE.fraisSociete)} € de frais de gestion pour une société, taux ${ANNEE}, sans ACRE ni TVA. `;

// ---------- Sommaire des guides ----------

function pageSommaire() {
  const chemin = GUIDES.sommaire;
  const corps = `    <nav class="ariane" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › Guides</nav>
    <section class="intro">
      <h1>Guides pratiques du freelance ${ANNEE}</h1>
      <p class="chapo">Fixer son tarif, demander l'ACRE, changer de statut, connaître les seuils : des réponses courtes et chiffrées, mises à jour avec les taux ${ANNEE}.</p>
${avertissementHaut}
    </section>
    <section class="carte texte-seo">
      <h2>Tous les guides</h2>
      <ul class="en-bref">
${LISTE.map(([url, nom, desc]) => `        <li><a href="${url}"><strong>${nom}</strong></a> : ${desc}</li>`).join("\n")}
        <li><a href="/statuts/"><strong>Comparer les statuts</strong></a> : micro-entreprise, EURL ou SASU, chiffres à l'appui.</li>
        <li><a href="/tjm/"><strong>TJM en net</strong></a> : le revenu mensuel pour chaque tarif journalier, de ${PALIERS[0]} à ${nb(PALIERS.at(-1))} €.</li>
      </ul>
      <p><a class="bouton" href="/">Simuler mon revenu net</a></p>
${avertissementFin("")}
    </section>`;
  return {
    chemin,
    html: page({
      titre: `Guides du freelance ${ANNEE} : TJM, ACRE, statut, seuils`,
      description: `Guides pratiques ${ANNEE} pour freelances et micro-entrepreneurs : calculer son TJM, ACRE, passer de micro-entreprise à société, seuils et cotisations.`,
      chemin,
      type: "CollectionPage",
      jsonld: [filAriane([["Accueil", "/"], ["Guides", chemin]])],
      corps,
    }),
  };
}

// ---------- ACRE ----------

function pageAcre() {
  const chemin = GUIDES.acre;
  const acts = MICRO.activites;
  const TAUX_ACRE = 0.75; // taux minoré = 75 % du taux normal (micro, début d'activité à partir du 1er juillet 2026)
  const lignes = [
    ["Profession libérale non réglementée (BNC)", acts.bnc],
    ["Profession libérale réglementée (Cipav)", acts.cipav],
    ["Prestations de services commerciales ou artisanales (BIC)", acts.bicServices],
    ["Vente de marchandises (BIC)", acts.bicVente],
  ].map(([nom, a]) => `          <tr><th scope="row">${nom}</th><td>${pct1(a.cotis)}</td><td>${pct1(Math.round(a.cotis * TAUX_ACRE * 1000) / 1000)}</td></tr>`).join("\n");

  // Exemple : 12 mois sous ACRE en micro BNC (début au 1er jour d'un trimestre), 400 € par jour, 15 jours par mois
  const tjm = 400;
  const jours = 15 * 12;
  const caAcre = tjm * jours;
  const gain = caAcre * acts.bnc.cotis * (1 - TAUX_ACRE);
  const seuil75 = 0.75 * PASS;

  const faq = [
    [`Qui a droit à l'ACRE en ${ANNEE} ?`,
      "Depuis le 1er janvier 2026, l'ACRE est réservée à certains créateurs : demandeurs d'emploi indemnisés, demandeurs d'emploi non indemnisés inscrits à France Travail six mois sur les dix-huit derniers mois, bénéficiaires du RSA ou de l'ASS, jeunes de 18 à 25 ans, moins de 30 ans non indemnisés ou reconnus handicapés, créateurs en quartier prioritaire (QPV) ou en zone France ruralités revitalisation, notamment. Il faut aussi ne pas en avoir bénéficié dans les trois années précédentes."],
    ["L'ACRE est-elle automatique ?",
      "Non. Il faut la demander à l'Urssaf au plus tard 60 jours après la date de début d'activité indiquée sur le justificatif du guichet unique, y compris pour les dirigeants de société. Passé ce délai, l'aide n'est pas accordée."],
    [`Combien fait gagner l'ACRE en micro-entreprise en ${ANNEE} ?`,
      `Pour une activité démarrée à partir du 1er juillet 2026, les cotisations sont calculées à 75 % du taux normal, soit une baisse de 25 %. En profession libérale non réglementée, le taux passe de ${pct1(acts.bnc.cotis)} à ${pct1(acts.bnc.cotis * TAUX_ACRE)} du chiffre d'affaires. Avant le 1er juillet 2026, la réduction était de 50 %.`],
    ["Combien de temps dure l'ACRE ?",
      "En micro-entreprise, jusqu'à la fin du troisième trimestre civil qui suit le début d'activité : entre 9 et 12 mois selon la date de démarrage. Pour les autres indépendants et les dirigeants de société, 12 mois à compter de la création."],
    ["Faut-il l'ACRE pour toucher l'ARCE ?",
      "Oui. L'ARCE, versement en capital d'une partie des allocations chômage par France Travail, suppose d'avoir obtenu l'ACRE au préalable."],
  ];

  const corps = `${ariane(`ACRE ${ANNEE}`)}
    <section class="intro">
      <h1>ACRE ${ANNEE} : conditions, taux et demande, ce qui a changé</h1>
      <p class="chapo">L'aide aux créateurs et repreneurs d'entreprise allège les cotisations sociales la première année. En ${ANNEE}, elle est plus ciblée, plus faible (25 % au lieu de 50 % en micro-entreprise) et n'est plus jamais automatique.</p>
${avertissementHaut}
    </section>

    <section class="carte">
      <h2>Ce qui change en ${ANNEE}</h2>
      <div class="tableau-defilant">
      <table class="tableau tableau-criteres tableau-cles">
        <tbody>
          <tr><th scope="row">Qui y a droit</th><td>Seulement certains publics (demandeurs d'emploi, RSA, moins de 26 ans, QPV…) depuis le 1er janvier 2026</td></tr>
          <tr><th scope="row">Demande</th><td>Obligatoire pour tous, dans les 60 jours suivant le début d'activité</td></tr>
          <tr><th scope="row">Micro-entreprise</th><td>Cotisations à 75 % du taux normal pour une activité démarrée à partir du 1er juillet 2026 (50 % avant)</td></tr>
          <tr><th scope="row">EI au réel, EURL, SASU</th><td>Exonération de 25 % pour un revenu jusqu'à ${fmt(seuil75)}, dégressive jusqu'à ${fmt(PASS)}, nulle au-delà</td></tr>
          <tr><th scope="row">Durée</th><td>12 mois (micro : jusqu'à la fin du 3<sup>e</sup> trimestre civil suivant le début d'activité)</td></tr>
        </tbody>
      </table>
      </div>
    </section>

    <section class="carte texte-seo">
      <h2>Les conditions pour bénéficier de l'ACRE</h2>
      <p>Trois conditions cumulatives : être en début d'activité (création ou reprise), ne pas avoir eu l'ACRE dans les trois années précédentes, et faire partie de l'un des publics suivants :</p>
      <ul>
        <li>demandeur d'emploi indemnisé ;</li>
        <li>demandeur d'emploi non indemnisé inscrit à France Travail six mois au cours des dix-huit derniers mois ;</li>
        <li>bénéficiaire du RSA ou de l'allocation de solidarité spécifique (ASS) ;</li>
        <li>jeune de 18 à 25 ans révolus, ou de moins de 30 ans non indemnisé ou reconnu handicapé ;</li>
        <li>salarié ou licencié qui reprend son entreprise en sauvegarde, redressement ou liquidation judiciaire ;</li>
        <li>titulaire d'un contrat d'appui au projet d'entreprise (Cape), sous conditions ;</li>
        <li>créateur en quartier prioritaire de la politique de la ville (QPV) ou en zone France ruralités revitalisation (ZFRR, ZFRR+) ;</li>
        <li>bénéficiaire de la prestation partagée d'éducation de l'enfant (PreParE).</li>
      </ul>
      <p>Un salarié qui se lance en freelance sans passer par le chômage, et qui a plus de 25 ans, n'y a donc plus droit en ${ANNEE}, sauf s'il crée son activité dans une zone éligible.</p>
    </section>

    <section class="carte">
      <h2>Micro-entreprise : les taux de cotisations avec l'ACRE</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Activité</th><th scope="col">Sans ACRE</th><th scope="col">Avec ACRE</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">Taux en pourcentage du chiffre d'affaires encaissé, hors contribution à la formation professionnelle (non réduite). Taux minoré égal à 75 % du taux normal pour une activité démarrée à partir du 1er juillet 2026 (décret n° 2026-69 du 6 février 2026) ; l'Urssaf peut arrondir différemment le dernier chiffre. Pour une activité démarrée avant cette date, la réduction était de 50 % (par exemple ${pct1(acts.bnc.cotis / 2)} au lieu de ${pct1(acts.bnc.cotis)} en profession libérale).</p>
    </section>

    <section class="carte texte-seo">
      <h2>Combien l'ACRE fait gagner : un exemple</h2>
      <p>Une développeuse démarre en micro-entreprise un 1er janvier et facture ${nb(tjm)} € par jour, 15 jours par mois. Son ACRE court jusqu'à la fin du troisième trimestre civil suivant, le 31 décembre : 12 mois et ${fmt(caAcre)} de chiffre d'affaires.</p>
      <p>Avec l'ACRE, ses cotisations sur cette période baissent d'environ <strong>${fmt(gain)}</strong> (${pct1(acts.bnc.cotis)} ramené à ${pct1(acts.bnc.cotis * TAUX_ACRE)}). Avec l'ancienne règle à 50 %, le gain aurait été du double. Démarrer en début de trimestre (1er janvier, 1er avril, 1er juillet ou 1er octobre) donne la durée d'ACRE la plus longue : 12 mois. Démarrer le dernier jour d'un trimestre la réduit à 9 mois.</p>
      <p>En EURL, l'exonération porte sur les cotisations maladie, maternité, indemnités journalières, retraite de base, invalidité-décès et allocations familiales, mais pas sur la CSG-CRDS ni la retraite complémentaire. Elle ne joue plus du tout au-delà de ${fmt(PASS)} de revenu. En SASU, elle ne s'applique qu'au salaire du président : sans salaire, elle ne sert à rien.</p>
      <p><a class="bouton" href="/">Simuler mon revenu net</a></p>
    </section>

    <section class="carte texte-seo">
      <h2>Comment demander l'ACRE, étape par étape</h2>
      <ol>
        <li>Déclarez votre activité sur le guichet unique des formalités des entreprises (formalites.entreprises.gouv.fr).</li>
        <li>Téléchargez le justificatif de création d'activité : la date de début d'activité qui y figure lance le délai de 60 jours.</li>
        <li>Remplissez le formulaire de demande d'ACRE et envoyez-le à l'Urssaf depuis la messagerie de votre espace en ligne, avec les justificatifs de votre situation (attestation France Travail, RSA, pièce d'identité…).</li>
        <li>L'Urssaf répond sous 30 jours ; sans réponse dans ce délai, la demande est acceptée. L'attestation arrive dans votre messagerie.</li>
      </ol>
      <p>N'attendez pas votre première déclaration de chiffre d'affaires : le délai court même si vous n'avez encore rien encaissé.</p>
    </section>

${blocAffiliation("banque-pro")}

${blocFaq(faq)}

    <section class="carte texte-seo">
${blocSources([
    ["L'Acre : conditions et calcul (urssaf.fr)", "https://www.urssaf.fr/accueil/exoneration-acre-createur.html"],
    ["Aide à la création ou à la reprise d'une entreprise (service-public.fr)", "https://entreprendre.service-public.gouv.fr/vosdroits/F11677"],
    ["Réforme de l'Acre : décret n° 2026-69 (service-public.fr)", "https://entreprendre.service-public.gouv.fr/actualites/A18795"],
    ["Cotisations des micro-entrepreneurs (economie.gouv.fr)", "https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprises-quel-est-le-montant-de-vos-cotisations-sociales"],
  ])}
      <h2>Autres guides</h2>
${liensGuides(chemin)}
${avertissementFin("Exemple en profession libérale non réglementée, hors formation professionnelle. ")}
    </section>`;
  return {
    chemin,
    html: page({
      titre: texteBrut(`ACRE ${ANNEE} : conditions, taux (25 %) et demande en 60 jours`),
      description: texteBrut(`ACRE ${ANNEE} : qui y a encore droit, taux de cotisations réduits en micro-entreprise (${pct1(acts.bnc.cotis * TAUX_ACRE)} en BNC), exonération en EURL et SASU, et comment la demander dans les 60 jours.`),
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Guides", GUIDES.sommaire], [`ACRE ${ANNEE}`, chemin]]), faqJsonLd(faq)],
      corps,
    }),
  };
}

// ---------- Passer de micro-entreprise à société ----------

/** Frais réels annuels (pas de 500 €) à partir desquels l'EURL laisse plus que la micro, pour un CA donné. */
function seuilFraisEurl(ca) {
  for (let charges = 0; charges <= ca / 2; charges += 500) {
    const r = simuler(ca, { charges });
    if (r.eurl.net > r.micro.net) return charges;
  }
  return null;
}

function pageSociete() {
  const chemin = GUIDES.societe;
  const plafond = MICRO.activites.bnc.plafondCA;
  const caExemples = [40000, 60000, 80000];
  const lignes = caExemples.map((ca) => {
    const r = simuler(ca);
    const ordre = ["micro", "eurl", "sasu"].sort((a, b) => r[b].net - r[a].net);
    return `          <tr><th scope="row">${fmt(ca)}</th><td>${mois(r.micro.net)}</td><td>${mois(r.eurl.net)}</td><td>${mois(r.sasu.net)}</td><td>${NOMS_MAJ[ordre[0]]}</td></tr>`;
  }).join("\n");
  const frais = 15000;
  const caFrais = 60000;
  const rf = simuler(caFrais, { charges: frais });
  const seuilFrais = seuilFraisEurl(caFrais);

  const faq = [
    ["Peut-on transformer une micro-entreprise en société ?",
      "Pas directement : la micro-entreprise est une entreprise individuelle, la société est une personne distincte. En pratique, on crée la société (EURL ou SASU), puis on déclare la cessation de la micro-entreprise sur le guichet unique. Les clients, le savoir-faire et parfois le matériel peuvent être apportés à la société."],
    ["Quand passer de micro-entreprise à société ?",
      `Le plus souvent quand le chiffre d'affaires approche du plafond (${fmt(plafond)} en services), quand les frais réels dépassent nettement l'abattement forfaitaire, ou quand on veut séparer patrimoine personnel et professionnel avec un cadre adapté aux investissements. Tant que les frais restent faibles, la micro reste généralement plus avantageuse jusqu'au plafond.`],
    [`Combien coûte la création d'une EURL ou d'une SASU en ${ANNEE} ?`,
      "L'annonce légale de constitution coûte 124 € HT pour une EURL et 142 € HT pour une SASU en métropole (tarifs 2026). S'y ajoutent les frais d'immatriculation et, si vous en faites appel, un service de création en ligne ou un avocat. Il faut ensuite compter la tenue de la comptabilité, souvent confiée à un expert-comptable."],
    ["Faut-il attendre le 1er janvier pour changer de statut ?",
      "Non, on peut créer sa société à tout moment. Démarrer au 1er janvier simplifie toutefois les déclarations : une seule année de micro-entreprise à clôturer, et un premier exercice de société sur une année civile."],
  ];

  const corps = `${ariane("Passer de micro-entreprise à société")}
    <section class="intro">
      <h1>Passer de micro-entreprise à société : quand et comment</h1>
      <p class="chapo">Votre activité grandit, le plafond de la micro approche ou vos frais augmentent ? Voici quand la société (EURL ou SASU) devient intéressante, chiffres ${ANNEE} à l'appui, et les étapes pour faire le passage sans mauvaise surprise.</p>
${avertissementHaut}
    </section>

    <section class="carte">
      <h2>Micro ou société : net mensuel selon le chiffre d'affaires</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">CA annuel</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th><th scope="col">Le mieux</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">Net par mois après cotisations et impôt sur le revenu. ${HYP_STD}</p>
      <p><a class="bouton" href="/">Comparer avec mes chiffres</a></p>
    </section>

    <section class="carte texte-seo">
      <h2>Les trois signaux qui doivent vous faire réfléchir</h2>
      <ol>
        <li><strong>Vous approchez du plafond.</strong> Au-delà de ${fmt(plafond)} de chiffre d'affaires en services (${fmt(MICRO.activites.bicVente.plafondCA)} en vente) deux années de suite, vous sortez du régime micro. Mieux vaut préparer la suite avant d'y être contraint. Voir le <a href="${GUIDES.seuils}">guide des seuils ${ANNEE}</a>.</li>
        <li><strong>Vos frais réels sont importants.</strong> En micro, les cotisations portent sur le chiffre d'affaires, frais compris. En société, elles portent sur ce qui reste après les frais. Avec ${fmt(frais)} de frais par an pour ${fmt(caFrais)} de chiffre d'affaires, l'EURL laisse ${mois(rf.eurl.net)} par mois contre ${mois(rf.micro.net)} en micro.${seuilFrais ? ` Pour ce chiffre d'affaires, l'EURL passe devant dès environ ${fmt(seuilFrais)} de frais par an.` : ""} Avec peu de frais, en revanche, la micro reste devant jusqu'au plafond, comme le montre le tableau ci-dessus.</li>
        <li><strong>Vous voulez investir ou vous protéger.</strong> La société permet de laisser une partie des bénéfices dans l'entreprise (imposés à ${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)}), et la SASU donne une protection sociale proche de celle d'un salarié si elle verse un salaire.</li>
      </ol>
      <p>À l'inverse, la micro garde deux atouts : une gestion très simple et aucun frais de comptable. Pour le détail, voir nos comparatifs <a href="/statuts/micro-entreprise-ou-eurl/">micro-entreprise ou EURL</a> et <a href="/statuts/micro-entreprise-ou-sasu/">micro-entreprise ou SASU</a>.</p>
    </section>

    <section class="carte texte-seo">
      <h2>EURL ou SASU : laquelle choisir après la micro ?</h2>
      <p>L'<strong>EURL</strong> (gérant travailleur non salarié) coûte moins cher en cotisations pour un même revenu : c'est souvent le choix le plus rentable si vous vous versez tout en rémunération. La <strong>SASU</strong> (président assimilé salarié) cotise plus cher sur le salaire, mais permet de se rémunérer en dividendes sans cotisations sociales, et offre une meilleure couverture maladie et prévoyance. Notre comparatif <a href="/statuts/eurl-ou-sasu/">EURL ou SASU</a> chiffre les deux.</p>
    </section>

    <section class="carte texte-seo">
      <h2>Les étapes du passage en société</h2>
      <ol>
        <li><strong>Simulez et faites-vous conseiller.</strong> Comparez les statuts avec vos vrais chiffres, puis validez votre choix avec un expert-comptable.</li>
        <li><strong>Rédigez les statuts</strong> de l'EURL ou de la SASU (seul, avec un modèle, ou via un service en ligne).</li>
        <li><strong>Ouvrez un compte bancaire professionnel</strong> au nom de la société en formation et déposez-y le capital (1 € minimum, librement fixé).</li>
        <li><strong>Publiez l'annonce légale</strong> de constitution : 124 € HT pour une EURL, 142 € HT pour une SASU en métropole en ${ANNEE}.</li>
        <li><strong>Immatriculez la société</strong> sur le guichet unique (formalites.entreprises.gouv.fr).</li>
        <li><strong>Déclarez la cessation de la micro-entreprise</strong> sur le même guichet, puis faites vos dernières déclarations de chiffre d'affaires à l'Urssaf.</li>
        <li><strong>Prévenez vos clients</strong> : nouvelles coordonnées, nouveau numéro SIREN, et facturation de la TVA si la société n'est pas en franchise.</li>
      </ol>
      <p>Si vous démarrez votre société en sortant du chômage, vérifiez si vous avez droit à l'<a href="${GUIDES.acre}">ACRE ${ANNEE}</a> : la demande doit être faite dans les 60 jours.</p>
    </section>

${blocAffiliation("banque-pro")}
${blocAffiliation("creation-societe")}
${blocAffiliation("comptable-en-ligne")}

${blocFaq(faq)}

    <section class="carte texte-seo">
${blocSources([
    ["Tarifs 2026 des annonces légales (service-public.fr)", "https://entreprendre.service-public.gouv.fr/actualites/A18724"],
    ["Dépassement des seuils de la micro-entreprise (economie.gouv.fr)", "https://www.economie.gouv.fr/entreprises/gerer-sa-micro-entreprise/micro-entreprise-que-se-passe-t-il-quand-le-seuil-de-chiffre-daffaires-est-depasse"],
    ["Plafonds de chiffre d'affaires (autoentrepreneur.urssaf.fr)", "https://www.autoentrepreneur.urssaf.fr/portail/accueil/sinformer-sur-le-statut/lessentiel-du-statut.html"],
  ])}
      <h2>Autres guides</h2>
${liensGuides(chemin)}
${avertissementFin(`${HYP_STD}EURL à l'impôt sur les sociétés avec toute la rémunération versée au gérant, SASU avec la meilleure répartition salaire et dividendes. `)}
    </section>`;
  return {
    chemin,
    html: page({
      titre: texteBrut(`Passer de micro-entreprise à société (EURL, SASU) en ${ANNEE} : quand et comment`),
      description: texteBrut(`Quand quitter la micro-entreprise pour une EURL ou une SASU ? Seuils de chiffre d'affaires et de frais ${ANNEE}, comparaison du net, étapes et coût du passage en société.`),
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Guides", GUIDES.sommaire], ["Passer de micro-entreprise à société", chemin]]), faqJsonLd(faq)],
      corps,
    }),
  };
}

// ---------- Calculer son TJM ----------

/** TJM (arrondi à 10 € au-dessus) pour obtenir un net mensuel donné dans le statut k. */
function tjmPourNet(netMensuel, k, jours) {
  let bas = 50, haut = 3000;
  for (let i = 0; i < 40; i++) {
    const m = (bas + haut) / 2;
    if (simuler(m * jours)[k].net / 12 >= netMensuel) haut = m; else bas = m;
  }
  return Math.ceil(haut / 10) * 10;
}

const palierProche = (tjm) => PALIERS.reduce((a, b) => (Math.abs(b - tjm) < Math.abs(a - tjm) ? b : a));

function pageTJM() {
  const chemin = GUIDES.tjm;
  const JOURS = 200;
  const NETS = [2000, 2500, 3000, 3500, 4000, 5000, 6000];
  const lignes = NETS.map((n) => {
    const cell = (k) => {
      const t = tjmPourNet(n, k, JOURS);
      if (k === "micro" && t * JOURS > MICRO.activites.bnc.plafondCA) return `<span class="hors">hors plafond</span>`;
      return `<a href="${cheminPalier(palierProche(t))}">${nb(t)} €</a>`;
    };
    return `          <tr><th scope="row">${nb(n)} €</th><td>${cell("micro")}</td><td>${cell("eurl")}</td><td>${cell("sasu")}</td></tr>`;
  }).join("\n");

  // Exemple détaillé : 3 000 € net par mois en micro
  const cible = 3000;
  const tMicro = tjmPourNet(cible, "micro", JOURS);
  const tMicro180 = tjmPourNet(cible, "micro", 180);
  // 2026 : 365 jours - 104 jours de week-end - 9 jours fériés en semaine. À recalculer chaque année.
  const joursOuvres = 252;
  const congesSalarie = 25;
  const joursSalarie = joursOuvres - congesSalarie;

  const faq = [
    ["Comment calculer son TJM ?",
      `Partez du revenu net que vous voulez par mois, ajoutez vos frais, vos cotisations et vos impôts pour obtenir le chiffre d'affaires annuel nécessaire, puis divisez par le nombre de jours que vous facturerez réellement dans l'année (souvent 180 à 200, pas ${joursOuvres}). Par exemple, pour ${nb(cible)} € net par mois en micro-entreprise sur ${JOURS} jours, il faut facturer environ ${nb(tMicro)} € par jour.`],
    ["Combien de jours facture un freelance par an ?",
      `Un salarié à temps plein travaille environ ${joursSalarie} jours en ${ANNEE}, congés déduits. Un freelance doit encore en retirer la prospection, l'administratif, la formation et les périodes sans mission : 180 à 200 jours facturés est une hypothèse raisonnable, moins la première année.`],
    ["Quel TJM pour remplacer un salaire ?",
      `Une règle souvent citée consiste à diviser le salaire brut annuel par 100 à 120 pour obtenir un TJM équivalent. Elle donne un ordre de grandeur, mais elle dépend beaucoup du statut et du nombre de jours facturés : mieux vaut partir du net visé, comme dans le tableau de cette page.`],
    ["Faut-il facturer la TVA en plus du TJM ?",
      "Le TJM s'entend hors taxes. Si vous dépassez la franchise en base de TVA, vous ajoutez 20 % de TVA sur vos factures, que vous reversez ensuite à l'État : elle ne change pas votre revenu, mais elle augmente le prix payé par les clients particuliers."],
  ];

  const corps = `${ariane("Calculer son TJM")}
    <section class="intro">
      <h1>Calculer son TJM : quel tarif journalier pour le salaire que vous visez</h1>
      <p class="chapo">Combien facturer par jour pour toucher 2 500, 3 000 ou 4 000 € net par mois ? La réponse dépend du nombre de jours facturés et du statut. Voici la méthode et le tableau ${ANNEE}, calculé avec les vrais taux de cotisations et d'impôt.</p>
${avertissementHaut}
    </section>

    <section class="carte">
      <h2>Le TJM à facturer selon le net mensuel visé</h2>
      <div class="tableau-defilant">
      <table class="tableau">
        <thead><tr><th scope="col">Net par mois visé</th><th scope="col">Micro</th><th scope="col">EURL</th><th scope="col">SASU</th></tr></thead>
        <tbody>
${lignes}
        </tbody>
      </table>
      </div>
      <p class="note">TJM hors taxes arrondi à 10 € au-dessus, pour ${JOURS} jours facturés par an. Net après cotisations et impôt sur le revenu. ${HYP_STD}Cliquez sur un TJM pour voir le détail du calcul au palier le plus proche.</p>
      <p><a class="bouton" href="/">Tester mon TJM</a></p>
    </section>

    <section class="carte texte-seo">
      <h2>La méthode en trois étapes</h2>
      <ol>
        <li><strong>Fixez le nombre de jours facturés.</strong> L'année ${ANNEE} compte ${joursOuvres} jours ouvrés. Retirez vos congés (${congesSalarie} jours pour un salarié), la prospection, l'administratif, la formation et les temps morts entre deux missions : la plupart des freelances facturent entre 180 et 200 jours. La première année, comptez plutôt moins.</li>
        <li><strong>Calculez le chiffre d'affaires nécessaire.</strong> Au net mensuel visé, ajoutez vos frais professionnels (matériel, logiciels, assurance, comptable), vos cotisations sociales et votre impôt. En micro-entreprise, les cotisations représentent ${pct1(MICRO.activites.bnc.cotis + MICRO.activites.bnc.cfp)} du chiffre d'affaires en profession libérale.</li>
        <li><strong>Divisez par le nombre de jours.</strong> Le résultat est votre TJM minimum. Comparez-le ensuite aux tarifs pratiqués dans votre métier et ajustez.</li>
      </ol>
    </section>

    <section class="carte texte-seo">
      <h2>Un exemple : ${nb(cible)} € net par mois</h2>
      <p>En micro-entreprise, profession libérale, avec ${nb(BASE.charges)} € de frais par an : il faut facturer environ <strong>${nb(tMicro)} € par jour</strong> sur ${JOURS} jours, soit ${fmt(tMicro * JOURS)} de chiffre d'affaires dans l'année. Si vous ne facturez que 180 jours, le TJM nécessaire monte à ${nb(tMicro180)} €.</p>
      <p>Les jours facturés pèsent donc autant que le statut. Avant de baisser votre tarif pour décrocher une mission, vérifiez ce qu'il vous laisse vraiment avec notre <a href="/tjm/">tableau des TJM en net</a>.</p>
      <p>Attention au plafond de la micro-entreprise : à ${nb(tMicro)} € par jour, ${fmt(MICRO.activites.bnc.plafondCA)} de chiffre d'affaires est atteint en ${Math.floor(MICRO.activites.bnc.plafondCA / tMicro)} jours. Au-delà, voir <a href="${GUIDES.societe}">passer de micro-entreprise à société</a>.</p>
    </section>

${blocAffiliation("logiciel-facturation")}

${blocFaq(faq)}

    <section class="carte texte-seo">
      <h2>Autres guides</h2>
${liensGuides(chemin)}
${avertissementFin(`${HYP_STD}`)}
    </section>`;
  return {
    chemin,
    html: page({
      titre: texteBrut(`Calculer son TJM en ${ANNEE} : quel tarif journalier pour quel salaire net ?`),
      description: texteBrut(`Calcul du TJM freelance ${ANNEE} : le tarif journalier à facturer pour toucher de ${nb(NETS[0])} à ${nb(NETS.at(-1))} € net par mois, en micro-entreprise, EURL ou SASU, et la méthode pas à pas.`),
      chemin,
      type: "Article",
      jsonld: [filAriane([["Accueil", "/"], ["Guides", GUIDES.sommaire], ["Calculer son TJM", chemin]]), faqJsonLd(faq)],
      corps,
    }),
  };
}

/** Écrit les guides et renvoie leurs chemins (pour le sitemap). */
export function genererPagesGuides(ecrire) {
  const pages = [pageSommaire(), pageTJM(), pageAcre(), pageSociete()];
  for (const p of pages) ecrire(`${p.chemin.slice(1)}index.html`, p.html);
  return pages.map((p) => p.chemin);
}
