// Contenu propre à chaque page TJM : une question concrète par tarif, avec des chiffres calculés par le moteur.
// Chaque sujet renvoie { titre, html, accroche }. « accroche » sert de seconde phrase à la description Google.
//
// Quand un texte affirme quelque chose (« la micro reste devant »), verifier() contrôle que les calculs
// le confirment encore. Si une mise à jour des taux rend un texte faux, la génération s'arrête :
// il faut alors réécrire le texte concerné.
import { simulerTout, simulerSASU, fmt } from "../assets/js/moteur.js";
import { ANNEE, MICRO, IS, IR } from "../assets/js/taux-2027.js";
import { nb, mois, pct } from "./gabarit.js";

const PLAFOND = MICRO.activites.bnc.plafondCA;
const TVA = MICRO.franchiseTVA;
// Salaire brut qui valide 4 trimestres de retraite : 4 × 150 heures au Smic en vigueur au 1er janvier 2027 (12,51 €).
const SALAIRE_4_TRIMESTRES = 7506;
// Contribution exceptionnelle sur les hauts revenus, personne seule (service-public.fr, fiche F31130).
const SEUIL_CEHR = 250000;

function verifier(condition, sujet) {
  if (!condition) throw new Error(`Page TJM, sujet « ${sujet} » : le texte ne correspond plus aux calculs, à réécrire.`);
}

function tableau(entetes, lignes) {
  const tete = entetes.map((e) => `<th scope="col">${e}</th>`).join("");
  const corps = lignes.map(([premier, ...reste]) => `          <tr><th scope="row">${premier}</th>${reste.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n");
  return `<div class="tableau-defilant">
      <table class="tableau">
        <thead><tr>${tete}</tr></thead>
        <tbody>
${corps}
        </tbody>
      </table>
      </div>`;
}

const p = (...textes) => textes.map((t) => `<p>${t}</p>`).join("\n      ");

/** sim(jours, options) : résultats des trois statuts pour ce TJM. base : hypothèses communes du site. */
export const SUJETS = {
  200(sim) {
    const cible = 2000;
    let jours = 1;
    while (sim(jours).micro.net / 12 < cible) jours += 1;
    const a200 = sim(200).micro;
    return {
      titre: "Combien de jours pour toucher 2 000 € net par mois ?",
      accroche: `Il faut ${jours} jours facturés pour 2 000 € net par mois.`,
      html: p(
        `En micro-entreprise, il faut facturer <strong>${jours} jours dans l'année</strong> à 200 € pour garder 2 000 € par mois après cotisations et impôt, soit environ ${nb(jours / 12)} jours par mois.`,
        `Chaque jour facturé en moins vous coûte environ ${fmt((a200.net - sim(190).micro.net) / 10)} net. À ce tarif, une semaine sans mission se voit tout de suite : gardez de côté au moins un mois de revenu avant de vous lancer.`,
      ),
    };
  },
  250(sim) {
    const classique = sim(200).micro;
    const vl = sim(200, { versementLiberatoire: true }).micro;
    verifier(vl.net > classique.net, 250);
    return {
      titre: "Le versement libératoire vaut-il le coup à 250 € ?",
      accroche: `Avec le versement libératoire : ${mois(vl.net)}.`,
      html: `${tableau(["Micro-entreprise, 200 jours", "Impôt par an", "Net par mois"], [
        ["Impôt classique", fmt(classique.impot), mois(classique.net)],
        ["Versement libératoire (2,2 % du CA)", fmt(vl.impot), mois(vl.net)],
      ])}
      ${p(
        `Pour un célibataire sans autre revenu, le versement libératoire fait gagner environ <strong>${fmt((vl.net - classique.net) / 12)} par mois</strong> à ce niveau de chiffre d'affaires.`,
        "Cette option est réservée aux foyers dont le revenu fiscal de référence reste sous un plafond, et elle se demande à l'Urssaf. Si vous avez peu travaillé dans l'année, l'impôt classique peut au contraire être plus bas, voire nul.",
      )}`,
    };
  },
  300(sim) {
    const frais = [0, 5000, 10000, 15000];
    let bascule = 0;
    while (sim(200, { charges: bascule }).micro.net >= sim(200, { charges: bascule }).eurl.net) bascule += 100;
    return {
      titre: "À partir de combien de frais quitter la micro ?",
      accroche: `L'EURL passe devant la micro dès ${fmt(bascule)} de frais par an.`,
      html: `${tableau(["Frais par an", "Micro", "EURL", "SASU"], frais.map((c) => {
        const r = sim(200, { charges: c });
        return [fmt(c), mois(r.micro.net), mois(r.eurl.net), mois(r.sasu.net)];
      }))}
      ${p(
        `À 300 € par jour, la micro gagne tant que vos frais restent faibles. L'EURL passe devant à partir d'environ <strong>${fmt(bascule)} de frais par an</strong>, soit ${fmt(bascule / 12)} par mois.`,
        "Comptez tout ce que vous payez pour travailler : matériel, logiciels, coworking, déplacements, assurance, sous-traitance. En micro, ces dépenses ne réduisent ni vos cotisations ni votre impôt.",
      )}`,
    };
  },
  350(sim) {
    const joursTVA = Math.floor(TVA.services / 350);
    const joursMajore = Math.floor(TVA.servicesMajore / 350);
    const ttc = 350 * 1.2;
    const htSiTTC = 350 / 1.2;
    return {
      titre: "TVA : 350 € HT ou 420 € TTC, qui paie la différence ?",
      accroche: `TVA à facturer après ${joursTVA} jours.`,
      html: p(
        `À 350 € par jour, vous dépassez la franchise de TVA (${fmt(TVA.services)}) après <strong>${joursTVA} jours facturés</strong>, et le seuil majoré (${fmt(TVA.servicesMajore)}) après ${joursMajore} jours. Dès que ce second seuil est franchi, la TVA est due immédiatement.`,
        `Avec un client professionnel, cela ne change rien : vous facturez ${fmt(ttc)} TTC et il récupère les 70 € de TVA. Avec un client particulier, le prix affiché augmente. S'il refuse de payer plus que 350 €, il ne vous reste que ${fmt(htSiTTC)} hors taxes par jour.`,
        `Dans ce cas, votre revenu en micro sur 200 jours passerait de ${mois(sim(200).micro.net)} à ${mois(sim((200 * htSiTTC) / 350).micro.net)} par mois. Annoncez donc toujours vos prix hors taxes.`,
      ),
    };
  },
  400(sim) {
    const max = Math.floor(PLAFOND / 400);
    verifier(max > 200 && max < 220, 400);
    const r = sim(max);
    return {
      titre: "Jusqu'où aller avant le plafond de la micro ?",
      accroche: `Plafond de la micro atteint après ${max} jours.`,
      html: p(
        `400 € est le dernier palier où la micro-entreprise tient sur une année de 200 jours. Il ne reste que ${fmt(PLAFOND - 80000)} de marge, soit <strong>${max - 200} jours de plus</strong> avant le plafond de ${fmt(PLAFOND)}.`,
        `À ${max} jours, vous touchez ${mois(r.micro.net)} par mois en micro, contre ${mois(r.eurl.net)} en EURL. C'est à peu près le maximum que ce régime peut vous laisser en profession libérale avec peu de frais.`,
        "Le plafond se calcule sur l'argent encaissé, pas sur les factures envoyées. Une facture de décembre payée en janvier compte pour l'année suivante. Et si vous démarrez en cours d'année, le plafond est réduit au prorata.",
      ),
    };
  },
  450(sim) {
    const max = Math.floor(PLAFOND / 450);
    const enMicro = sim(max).micro.net;
    let egalite = max;
    while (sim(egalite).eurl.net < enMicro) egalite += 1;
    verifier(egalite > 200, 450);
    return {
      titre: `${max} jours en micro ou 200 jours en société ?`,
      accroche: `${max} jours en micro rapportent plus que 200 jours en EURL.`,
      html: `${tableau(["Rythme", "Statut", "Net par mois"], [
        [`${max} jours`, "Micro-entreprise", mois(enMicro)],
        ["200 jours", "EURL", mois(sim(200).eurl.net)],
        ["200 jours", "SASU", mois(sim(200).sasu.net)],
        [`${egalite} jours`, "EURL", mois(sim(egalite).eurl.net)],
      ])}
      ${p(
        `Résultat surprenant : à 450 €, s'arrêter à ${max} jours en micro laisse <strong>plus d'argent</strong> que travailler 200 jours en société. Il faut facturer environ ${egalite} jours en EURL pour retrouver le même revenu.`,
        "Avant de créer une société, regardez donc si vous pouvez rester juste sous le plafond et prendre quelques semaines de repos. La société redevient intéressante si vos frais sont élevés ou si vous voulez facturer nettement plus.",
      )}`,
    };
  },
  500(sim) {
    const quatre = sim(160);
    const cinq = sim(200);
    return {
      titre: "La semaine de quatre jours à 500 €",
      accroche: `À quatre jours par semaine : ${mois(quatre.micro.net)} en micro.`,
      html: p(
        `Passer de cinq à quatre jours par semaine ramène une année de 200 jours à 160 jours. Votre chiffre d'affaires baisse de 20 %, à ${fmt(80000)}, et repasse sous le plafond de la micro-entreprise.`,
        `Vous gardez alors <strong>${mois(quatre.micro.net)} par mois en micro</strong>, contre ${mois(cinq.eurl.net)} à temps plein en EURL. Vous travaillez 40 jours de moins pour ${pct(1 - quatre.micro.net / cinq.eurl.net)} de revenu en moins.`,
        `Autrement dit, ces 40 jours supplémentaires ne rapportent que ${fmt((cinq.eurl.net - quatre.micro.net) / 40)} net chacun. À ce tarif, la semaine de quatre jours mérite un vrai calcul.`,
      ),
    };
  },
  550(sim) {
    const seul = sim(200);
    const couple = sim(200, { couple: true, parts: 2 });
    const avecSalaire = sim(200, { couple: true, parts: 2, autresRevenus: 27000 });
    verifier(couple.eurl.net > seul.eurl.net && avecSalaire.eurl.net < seul.eurl.net, 550);
    return {
      titre: "Célibataire ou en couple : ce que ça change",
      accroche: `En couple sans autre revenu : ${mois(couple.eurl.net)}.`,
      html: `${tableau(["Foyer", "EURL", "SASU"], [
        ["Célibataire", mois(seul.eurl.net), mois(seul.sasu.net)],
        ["Couple, conjoint sans revenu", mois(couple.eurl.net), mois(couple.sasu.net)],
        ["Couple, conjoint avec 27 000 € imposables", mois(avecSalaire.eurl.net), mois(avecSalaire.sasu.net)],
      ])}
      ${p(
        `Marié ou pacsé, vous partagez votre revenu imposable en deux parts. Si votre conjoint ne travaille pas, l'EURL vous laisse <strong>${fmt((couple.eurl.net - seul.eurl.net) / 12)} de plus par mois</strong> à 550 €. La SASU en profite moins, car ses dividendes sont taxés à taux fixe.`,
        "Si votre conjoint a déjà un salaire, l'effet s'inverse : vos revenus s'ajoutent aux siens et sont taxés plus haut. Les montants du tableau ne comptent que l'impôt ajouté par votre activité.",
      )}`,
    };
  },
  600(sim) {
    const frais = [1500, 5000, 10000, 20000];
    const cout = (sim(200, { charges: 5000 }).eurl.net - sim(200, { charges: 10000 }).eurl.net) / 5;
    return {
      titre: "Combien vous coûte vraiment un achat de 1 000 € ?",
      accroche: `Un achat pro de 1 000 € ne coûte que ${fmt(cout)} de net en EURL.`,
      html: `${tableau(["Frais pro par an", "EURL", "SASU"], frais.map((c) => {
        const r = sim(200, { charges: c });
        return [fmt(c), mois(r.eurl.net), mois(r.sasu.net)];
      }))}
      ${p(
        `En société, un ordinateur ou une formation se déduit du bénéfice avant cotisations et impôt. À 600 € de TJM, une dépense de 1 000 € ne réduit votre revenu net que d'environ <strong>${fmt(cout)} en EURL</strong>. Le reste, vous l'auriez versé en cotisations et en impôt.`,
        "Cela ne rend pas une dépense inutile intéressante : vous payez toujours une partie de votre poche. Et seules les dépenses faites pour l'activité sont déductibles.",
      )}`,
    };
  },
  650(sim) {
    const foyers = [["Célibataire", { parts: 1 }], ["Couple sans enfant", { couple: true, parts: 2 }], ["Couple, 1 enfant", { couple: true, parts: 2.5 }], ["Couple, 2 enfants", { couple: true, parts: 3 }]];
    const res = foyers.map(([nom, o]) => [nom, sim(200, o)]);
    const gain = res[3][1].eurl.net - res[1][1].eurl.net;
    return {
      titre: "Avec des enfants, combien gardez-vous ?",
      accroche: `Avec deux enfants en couple : ${mois(res[3][1].eurl.net)}.`,
      html: `${tableau(["Foyer (conjoint sans revenu)", "EURL", "SASU"], res.map(([nom, r]) => [nom, mois(r.eurl.net), mois(r.sasu.net)]))}
      ${p(
        `Chaque enfant ajoute une demi-part (une part entière à partir du troisième), ce qui fait baisser l'impôt sur la rémunération. En EURL à 650 €, deux enfants font gagner <strong>${fmt(gain / 12)} par mois</strong> à un couple.`,
        `Cet avantage est limité par la loi à ${fmt(IR.plafondDemiPart)} d'impôt par demi-part. En SASU, il est plus faible quand une grande partie du revenu vient des dividendes, car le nombre de parts ne change rien à leur taxation à 31,4 %.`,
      )}`,
    };
  },
  700(sim, base) {
    const ca = 140000;
    const sasu = (strategie) => simulerSASU({ ...base, ca, strategie }, base);
    const [salaire, dividendes, mixte] = ["salaire", "dividendes", "optimise"].map(sasu);
    verifier(mixte.net > dividendes.net && dividendes.net > salaire.net, 700);
    return {
      titre: "SASU : tout en salaire ou tout en dividendes ?",
      accroche: `Tout en salaire : ${mois(salaire.net)} ; avec dividendes : ${mois(mixte.net)}.`,
      html: `${tableau(["Choix en SASU", "Salaire brut par an", "Dividendes", "Net par mois"], [
        ["Tout en salaire", fmt(salaire.salaireBrut), fmt(0), mois(salaire.net)],
        ["Tout en dividendes", fmt(0), fmt(dividendes.dividendes), mois(dividendes.net)],
        ["Un peu des deux", fmt(mixte.salaireBrut), fmt(mixte.dividendes), mois(mixte.net)],
      ])}
      ${p(
        `À 700 € par jour, le mélange laisse <strong>${fmt((mixte.net - salaire.net) / 12)} de plus par mois</strong> que le tout salaire. Un petit salaire utilise les premières tranches de l'impôt, puis les dividendes prennent le relais sans cotisations sociales.`,
        "Le revers : les dividendes n'ouvrent aucun droit à la retraite ni aux indemnités journalières. Le tout dividendes expose aussi à la taxe PUMa, une cotisation maladie qui n'est pas comptée dans ce tableau.",
      )}`,
    };
  },
  750(sim) {
    const avant = sim(200);
    const apres = sim(210);
    const supplement = 7500;
    const gE = apres.eurl.net - avant.eurl.net;
    const gS = apres.sasu.net - avant.sasu.net;
    return {
      titre: "Que rapportent 10 jours de plus à 750 € ?",
      accroche: `Dix jours de plus rapportent ${fmt(Math.max(gE, gS))} net.`,
      html: `${tableau(["10 jours de plus", "EURL", "SASU"], [
        ["Chiffre d'affaires en plus", fmt(supplement), fmt(supplement)],
        ["Net en plus, après impôt", fmt(gE), fmt(gS)],
        ["Part que vous gardez", pct(gE / supplement), pct(gS / supplement)],
      ])}
      ${p(
        `Accepter deux semaines de mission en plus rapporte ${fmt(supplement)} de chiffre d'affaires, mais <strong>${fmt(gE)} net en EURL</strong> et ${fmt(gS)} en SASU. Ces derniers euros sont les plus taxés de l'année.`,
        `Ramené à la journée, vous gardez ${fmt(Math.max(gE, gS) / 10)} au mieux sur 750 € facturés. C'est ce chiffre qu'il faut comparer à une semaine de vacances, pas votre TJM.`,
      )}`,
    };
  },
  800(sim) {
    let bascule = 150;
    while (sim(bascule).sasu.net <= sim(bascule).eurl.net) bascule += 1;
    verifier(bascule > 185 && bascule < 220, 800);
    const jours = [160, 180, 200, 220, 230];
    return {
      titre: "800 €, le tarif où la SASU rattrape l'EURL",
      accroche: `La SASU passe devant l'EURL à ${bascule} jours.`,
      html: `${tableau(["Jours facturés", "Écart par mois", "Avantage"], jours.map((j) => {
        const r = sim(j);
        const e = (r.eurl.net - r.sasu.net) / 12;
        return [`${j} jours`, fmt(Math.abs(e)), e > 0 ? "EURL" : "SASU"];
      }))}
      ${p(
        `À ce tarif, les deux sociétés se valent presque. La SASU passe devant à partir de <strong>${bascule} jours facturés</strong>, quand les dividendes pèsent assez lourd pour compenser l'impôt sur les sociétés.`,
        `L'écart reste sous ${fmt(Math.ceil(Math.max(...jours.map((j) => Math.abs(sim(j).eurl.net - sim(j).sasu.net) / 12)) / 10) * 10)} par mois entre 160 et 230 jours. Le revenu ne doit donc pas décider seul : l'EURL cotise pour la retraite sur toute la rémunération, la SASU laisse plus de liberté sur le moment où vous vous payez.`,
      )}`,
    };
  },
  850(sim) {
    const s = sim(200).sasu;
    verifier(s.salaireBrut > SALAIRE_4_TRIMESTRES && Math.abs(sim(200).eurl.net - s.net) / 12 < 100, 850);
    return {
      titre: "Quelle retraite avec un petit salaire de SASU ?",
      accroche: `Salaire de président retenu : ${fmt(s.salaireBrut)} brut par an.`,
      html: p(
        `Dans notre calcul, le président se verse ${fmt(s.salaireBrut)} brut par an et ${fmt(s.dividendes)} de dividendes. Pour valider quatre trimestres de retraite en ${ANNEE}, il suffit d'un salaire de ${fmt(SALAIRE_4_TRIMESTRES)} brut : <strong>l'année est donc complète</strong>.`,
        `Mais valider des trimestres ne fixe pas le montant de la pension. La retraite de base et les points complémentaires se calculent sur ce petit salaire, soit ${pct(s.salaireBrut / 170000)} de votre chiffre d'affaires, et pas sur les dividendes.`,
        `En EURL, vous toucheriez ${mois(sim(200).eurl.net)} par mois au lieu de ${mois(s.net)}, en cotisant sur toute votre rémunération. L'écart n'est que de ${fmt(Math.abs(sim(200).eurl.net - s.net) / 12)} par mois : à ce tarif, la retraite doit peser dans votre choix autant que le revenu immédiat.`,
      ),
    };
  },
  900(sim) {
    const ca = 180000;
    const r = sim(200);
    const part = (x) => `${nb((x / ca) * 100)} €`;
    const ligne = (nom, k) => [nom, part(k(r.eurl)), part(k(r.sasu))];
    return {
      titre: "Sur 100 € facturés, où va l'argent ?",
      accroche: `Sur 100 € facturés, il vous en reste ${part(r.sasu.net)}.`,
      html: `${tableau(["Sur 100 € facturés", "EURL", "SASU"], [
        ligne("Cotisations et prélèvements sociaux", (x) => x.cotisations),
        ligne("Impôt sur les sociétés", (x) => x.is),
        ligne("Impôt sur le revenu", (x) => x.impot),
        ["Frais", part(3500), part(3500)],
        ligne("Ce qui vous reste", (x) => x.net),
      ])}
      ${p(
        `À 900 € par jour, les deux sociétés vous laissent <strong>à peu près la même part</strong>, mais pas pour les mêmes raisons. L'EURL paie surtout des cotisations, la SASU paie surtout des impôts.`,
        "La différence compte pour la suite : une partie des cotisations de l'EURL revient sous forme de retraite et d'indemnités journalières. L'impôt payé par la SASU, lui, n'ouvre aucun droit. Les montants sont arrondis à l'euro.",
      )}`,
    };
  },
  1000(sim) {
    const jours = [80, 100, 120, 150];
    const max = Math.floor(PLAFOND / 1000);
    return {
      titre: "Travailler la moitié de l'année à 1 000 € par jour",
      accroche: `Avec 100 jours par an : ${mois(sim(100).eurl.net)}.`,
      html: `${tableau(["Jours facturés", "Micro", "EURL", "SASU"], jours.map((j) => {
        const r = sim(j);
        return [`${j} jours`, r.micro.eligible ? mois(r.micro.net) : "hors plafond", mois(r.eurl.net), mois(r.sasu.net)];
      }))}
      ${p(
        `Avec des missions courtes de conseil ou de formation, vous ne facturerez sans doute pas 200 jours. Avec 100 jours, il vous reste déjà <strong>${mois(sim(100).eurl.net)} par mois en EURL</strong>.`,
        `Si vous facturez peu, la micro-entreprise reste possible jusqu'à ${max} jours par an. À ${max} jours, elle laisse ${mois(sim(max).micro.net)} par mois, sans comptable ni bilan.`,
      )}`,
    };
  },
  1100(sim) {
    const plein = sim(200).sasu.net;
    const cas = [["Aucun arrêt", 200], ["1 mois sans mission", 183], ["2 mois sans mission", 166], ["3 mois sans mission", 150]];
    return {
      titre: "Un mois sans mission : combien perdez-vous ?",
      accroche: `Un mois sans mission coûte ${fmt(plein - sim(183).sasu.net)} net.`,
      html: `${tableau(["Sur l'année, en SASU", "Jours facturés", "Net par mois", "Perte sur l'année"], cas.map(([nom, j]) => {
        const net = sim(j).sasu.net;
        return [nom, String(j), mois(net), fmt(plein - net)];
      }))}
      ${p(
        `Plus le TJM est élevé, plus les périodes creuses coûtent cher en chiffre d'affaires. À 1 100 €, un mois vide fait perdre ${fmt(17 * 1100)} facturés, mais <strong>${fmt(plein - sim(183).sasu.net)} de revenu net</strong> : les cotisations et les impôts baissent aussi.`,
        "Avant de refuser une mission un peu moins bien payée, comparez-la à cette perte. Et gardez une réserve dans la société : elle permet de vous payer pendant les mois creux.",
      )}`,
    };
  },
  1200(sim) {
    const ca = 240000;
    const s = sim(200).sasu;
    return {
      titre: "Quel argent mettre de côté chaque mois ?",
      accroche: `TVA à reverser : ${fmt((ca * 0.2) / 12)} par mois.`,
      html: `${tableau(["En SASU, moyenne par mois", "Montant"], [
        ["Encaissé, TVA comprise", fmt((ca * 1.2) / 12)],
        ["TVA à reverser", fmt((ca * 0.2) / 12)],
        ["Cotisations et prélèvements sociaux", fmt(s.cotisations / 12)],
        ["Impôt sur les sociétés", fmt(s.is / 12)],
        ["Impôt sur le revenu", fmt(s.impot / 12)],
        ["Frais", fmt(3500 / 12)],
        ["À vous, après impôt", fmt(s.net / 12)],
      ])}
      ${p(
        `À 1 200 € par jour, il entre en moyenne ${fmt((ca * 1.2) / 12)} par mois sur le compte de la société, mais seulement <strong>${pct(s.net / (ca * 1.2))} sont vraiment à vous</strong>. Le reste part à des dates différentes, parfois plusieurs mois plus tard.`,
        "Le piège classique est de dépenser la TVA et l'impôt sur les sociétés avant leur échéance. Un sous-compte dédié, alimenté à chaque paiement client, évite la mauvaise surprise. La TVA à reverser est ici calculée sans déduire celle de vos achats.",
      )}`,
    };
  },
  1500(sim) {
    const { eurl, sasu } = sim(200);
    // Revenu fiscal de référence approché : rémunération imposable, plus dividendes bruts en SASU.
    const rfrE = eurl.revenuImposable;
    const rfrS = sasu.revenuImposable + sasu.dividendes;
    verifier(rfrE < SEUIL_CEHR && rfrS < SEUIL_CEHR && eurl.revenuImposable > IR.tranches[3][0], 1500);
    return {
      titre: "Hauts revenus : quels impôts en plus à 1 500 € ?",
      accroche: "Tranche à 45 % et contribution hauts revenus expliquées.",
      html: p(
        `En EURL, votre revenu imposable atteint environ ${fmt(rfrE)}. Pour un célibataire, la part au-dessus de ${fmt(IR.tranches[3][0])} est taxée à <strong>45 %</strong>, la tranche la plus haute. En SASU, la rémunération reste dans les premières tranches et les dividendes sont taxés à taux fixe.`,
        `La contribution exceptionnelle sur les hauts revenus (3 %, puis 4 %) commence à ${fmt(SEUIL_CEHR)} de revenu fiscal de référence pour une personne seule. À 200 jours, vous restez dessous : environ ${fmt(rfrE)} en EURL et ${fmt(rfrS)} en SASU. Elle peut s'appliquer si vous avez d'autres revenus, et elle n'est pas comptée ici.`,
        `Rien ne vous oblige à tout vous verser la même année. Les bénéfices laissés dans la société ne paient que l'impôt sur les sociétés (${pct(IS.tauxReduit)} jusqu'à ${fmt(IS.seuilTauxReduit)}, puis ${pct(IS.tauxNormal)}), en attendant un investissement ou une année plus calme. À ce niveau, un expert-comptable est vite rentabilisé.`,
      ),
    };
  },
};

