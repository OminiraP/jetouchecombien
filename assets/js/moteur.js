// Moteur de calcul du simulateur jetouchecombien.fr
// Simulation indicative : ne remplace pas un expert-comptable.
import { PASS, MICRO, TNS, SALARIE, IS, DIVIDENDES, IR, PUMA } from "./taux-2026.js";

const clamp = (x, min, max) => Math.min(Math.max(x, min), max);
const pos = (x) => Math.max(0, x);

// ---------- Impôt sur le revenu ----------

function baremeParPart(quotient) {
  let impot = 0;
  let bas = 0;
  for (const [haut, taux] of IR.tranches) {
    if (quotient > bas) impot += (Math.min(quotient, haut) - bas) * taux;
    bas = haut;
  }
  return impot;
}

/** Impôt sur le revenu d'un foyer (barème, quotient familial plafonné, décote). */
export function impotRevenu(revenuImposable, parts = 1, couple = false) {
  const r = pos(revenuImposable);
  const partsBase = couple ? 2 : 1;
  parts = Math.max(parts, partsBase);
  const impotParts = parts * baremeParPart(r / parts);
  const impotBase = partsBase * baremeParPart(r / partsBase);
  const avantageMax = (parts - partsBase) * 2 * IR.plafondDemiPart;
  let impot = Math.max(impotParts, impotBase - avantageMax);
  const d = IR.decote;
  const seuil = couple ? d.seuilCouple : d.seuilSeul;
  const montant = couple ? d.montantCouple : d.montantSeul;
  if (impot < seuil) impot -= pos(montant - d.taux * impot);
  return Math.round(pos(impot));
}

/** Déduction forfaitaire de 10 % sur une rémunération (salaire ou gérance). */
export function deduction10(remuneration) {
  if (remuneration <= 0) return 0;
  return Math.min(clamp(remuneration * 0.1, IR.deduction10.min, IR.deduction10.max), remuneration);
}

/** Impôt supplémentaire dû par le foyer à cause de l'activité. */
function impotIncremental(revenuActivite, foyer) {
  const autres = pos(foyer.autresRevenus || 0);
  return impotRevenu(autres + revenuActivite, foyer.parts, foyer.couple) - impotRevenu(autres, foyer.parts, foyer.couple);
}

// ---------- Micro-entreprise ----------

export function simulerMicro({ ca, activite = "bnc", versementLiberatoire = false, charges = 0 }, foyer) {
  const a = MICRO.activites[activite];
  const cotisations = ca * (a.cotis + a.cfp);
  let impot;
  let revenuImposable = 0;
  if (versementLiberatoire) {
    impot = ca * a.vl;
  } else {
    const abattement = Math.min(Math.max(ca * a.abattement, MICRO.abattementMinimum), ca);
    revenuImposable = ca - abattement;
    impot = impotIncremental(revenuImposable, foyer);
  }
  const avantImpot = ca - cotisations - charges;
  const alertes = [];
  const horsPlafond = ca > a.plafondCA;
  if (horsPlafond) alertes.push(`Le CA dépasse le plafond de la micro-entreprise (${fmt(a.plafondCA)}) : ce statut n'est pas accessible durablement.`);
  const seuilTVA = activite === "bicVente" ? MICRO.franchiseTVA.vente : MICRO.franchiseTVA.services;
  if (ca > seuilTVA) alertes.push(`Au-delà de ${fmt(seuilTVA)} de CA, vous devez facturer la TVA (non prise en compte ici).`);
  if (charges > 0) alertes.push("En micro, vos frais réels ne sont pas déductibles : ils réduisent votre net sans baisser vos cotisations.");
  return {
    statut: "micro",
    eligible: !horsPlafond,
    ca,
    charges,
    cotisations,
    is: 0,
    impot,
    revenuImposable,
    netAvantImpot: avantImpot,
    net: avantImpot - impot,
    detail: [
      ["Cotisations sociales + formation", cotisations],
      [versementLiberatoire ? "Versement libératoire de l'impôt" : "Impôt sur le revenu (part liée à l'activité)", impot],
    ],
    alertes,
  };
}

// ---------- EURL à l'IS (gérant majoritaire TNS) ----------

function interpolerMaladie(ratio) {
  const pts = TNS.maladie;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (ratio <= x1) return y0 + ((y1 - y0) * (ratio - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

/** Cotisations TNS 2026 calculées sur l'assiette unique (revenu abattu). */
export function cotisationsTNS(assiette) {
  const A = pos(assiette);
  const ratio = A / PASS;
  const maladie = ratio <= 3
    ? interpolerMaladie(ratio) * A
    : TNS.maladie[TNS.maladie.length - 1][1] * 3 * PASS + TNS.maladieAuDela3PASS * (A - 3 * PASS);
  const ij = TNS.indemnitesJournalieres.taux * clamp(A, TNS.indemnitesJournalieres.assietteMin, TNS.indemnitesJournalieres.plafond);
  const rbA = Math.max(A, TNS.retraiteBase.assietteMin);
  const retraiteBase = TNS.retraiteBase.tauxPlafonne * Math.min(rbA, PASS) + TNS.retraiteBase.tauxDeplafonne * rbA;
  const rc = TNS.retraiteComplementaire;
  const retraiteComplementaire = rc.t1 * Math.min(A, PASS) + rc.t2 * clamp(A - PASS, 0, rc.plafondT2 - PASS);
  const invaliditeDeces = TNS.invaliditeDeces.taux * clamp(A, TNS.invaliditeDeces.assietteMin, PASS);
  const af = TNS.allocationsFamiliales;
  const tauxAF = ratio <= af.debut ? 0 : ratio >= af.fin ? af.taux : (af.taux * (ratio - af.debut)) / (af.fin - af.debut);
  const allocationsFamiliales = tauxAF * A;
  const csgDeductible = TNS.csgDeductible * A;
  const csgNonDeductibleCrds = (TNS.csgNonDeductible + TNS.crds) * A;
  const sociales = maladie + ij + retraiteBase + retraiteComplementaire + invaliditeDeces + allocationsFamiliales + TNS.cfp;
  return {
    maladie, ij, retraiteBase, retraiteComplementaire, invaliditeDeces, allocationsFamiliales,
    cfp: TNS.cfp, csgDeductible, csgNonDeductibleCrds,
    total: sociales + csgDeductible + csgNonDeductibleCrds,
  };
}

/** À partir de l'enveloppe consacrée au gérant (net + cotisations + CSG), calcule son net. */
export function remunerationTNS(enveloppe) {
  const B = pos(enveloppe);
  const abattement = clamp(B * TNS.abattement, TNS.abattementPlancher, TNS.abattementPlafond);
  const assiette = pos(B - abattement);
  const c = cotisationsTNS(assiette);
  const net = B - c.total;
  return { enveloppe: B, assiette, cotisations: c.total, detail: c, net, imposable: net + c.csgNonDeductibleCrds };
}

export function simulerEURL({ ca, charges = 0, fraisSociete = 0 }, foyer) {
  const resultat = ca - charges - fraisSociete;
  const r = remunerationTNS(resultat);
  const imposable = r.imposable - deduction10(r.imposable);
  const impot = impotIncremental(imposable, foyer);
  const alertes = [];
  if (r.net < 0) alertes.push("Le résultat ne couvre pas les cotisations minimales du gérant.");
  return {
    statut: "eurl",
    eligible: true,
    ca,
    charges,
    cotisations: r.cotisations,
    is: 0,
    impot,
    revenuImposable: imposable,
    netAvantImpot: r.net,
    net: r.net - impot,
    remuneration: r.net,
    dividendes: 0,
    detail: [
      ["Frais de gestion de la société", fraisSociete],
      ["Cotisations sociales TNS (dont CSG-CRDS)", r.cotisations],
      ["Impôt sur le revenu (part liée à l'activité)", impot],
    ],
    alertes,
  };
}

// ---------- SASU (président assimilé salarié) ----------

/** Cotisations sur un salaire brut annuel de président de SASU. */
export function cotisationsSalaire(brut) {
  const G = pos(brut);
  const t1 = Math.min(G, PASS);
  const t2 = clamp(G - PASS, 0, 7 * PASS);
  const cetBase = G > PASS ? Math.min(G, 8 * PASS) : 0;
  const P = SALARIE.patronal;
  const S = SALARIE.salarial;
  const patronales = P.deplafonne * G + P.plafonne * t1 + P.t1 * t1 + P.t2 * t2 + P.cet * cetBase;
  const salariales = S.deplafonne * G + S.plafonne * t1 + S.t1 * t1 + S.t2 * t2 + S.cet * cetBase;
  const baseCSG = G * SALARIE.assietteCSG;
  const csgDeductible = SALARIE.csgDeductible * baseCSG;
  const csgNonDeductibleCrds = (SALARIE.csgNonDeductible + SALARIE.crds) * baseCSG;
  const net = G - salariales - csgDeductible - csgNonDeductibleCrds;
  return {
    brut: G, patronales, salariales, csgDeductible, csgNonDeductibleCrds,
    cout: G + patronales,
    net,
    imposable: net + csgNonDeductibleCrds,
  };
}

/** Salaire brut correspondant à un coût total employeur donné (recherche par dichotomie). */
export function brutDepuisCout(cout) {
  if (cout <= 0) return 0;
  let lo = 0;
  let hi = cout;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cotisationsSalaire(mid).cout > cout) hi = mid; else lo = mid;
  }
  return lo;
}

export function impotSocietes(benefice) {
  const b = pos(benefice);
  return Math.min(b, IS.seuilTauxReduit) * IS.tauxReduit + pos(b - IS.seuilTauxReduit) * IS.tauxNormal;
}

function sasuPourCoutSalaire(coutSalaire, resultat, foyer) {
  const s = cotisationsSalaire(brutDepuisCout(coutSalaire));
  const benefice = pos(resultat - s.cout);
  const is = impotSocietes(benefice);
  const dividendes = benefice - is;
  const imposable = s.imposable - deduction10(s.imposable);
  const impotSalaire = impotIncremental(imposable, foyer);
  const irDividendes = dividendes * DIVIDENDES.pfuIR;
  const psDividendes = dividendes * DIVIDENDES.prelevementsSociaux;
  const netAvantImpot = s.net + dividendes - psDividendes;
  return {
    salaire: s, is, dividendes, irDividendes, psDividendes, impotSalaire, imposable,
    netAvantImpot,
    net: netAvantImpot - impotSalaire - irDividendes,
  };
}

/**
 * SASU : compare plusieurs répartitions salaire / dividendes.
 * strategie : "optimise" (meilleur net), "salaire" (100 % salaire) ou "dividendes" (0 salaire).
 */
export function simulerSASU({ ca, charges = 0, fraisSociete = 0, strategie = "optimise" }, foyer) {
  const resultat = pos(ca - charges - fraisSociete);
  let r;
  if (strategie === "salaire") r = sasuPourCoutSalaire(resultat, resultat, foyer);
  else if (strategie === "dividendes") r = sasuPourCoutSalaire(0, resultat, foyer);
  else {
    const pas = 200;
    for (let i = 0; i <= pas; i++) {
      const essai = sasuPourCoutSalaire((resultat * i) / pas, resultat, foyer);
      if (!r || essai.net > r.net) r = essai;
    }
  }
  const alertes = [];
  if (r.salaire.brut === 0) alertes.push("Sans salaire, le président ne cotise pas pour sa retraite ni sa protection sociale.");
  const risquePuma = r.salaire.brut < PUMA.seuilActivite && r.dividendes > PUMA.seuilCapital;
  if (risquePuma) alertes.push("Avec si peu de salaire, une cotisation maladie supplémentaire (taxe PUMa, jusqu'à 6,5 % d'une partie des dividendes) peut être due. Elle n'est pas comptée ici.");
  return {
    statut: "sasu",
    eligible: true,
    ca,
    charges,
    cotisations: r.salaire.patronales + r.salaire.salariales + r.salaire.csgDeductible + r.salaire.csgNonDeductibleCrds + r.psDividendes,
    is: r.is,
    impot: r.impotSalaire + r.irDividendes,
    revenuImposable: r.imposable,
    netAvantImpot: r.netAvantImpot,
    net: r.net,
    remuneration: r.salaire.net,
    salaireBrut: r.salaire.brut,
    dividendes: r.dividendes,
    risquePuma,
    detail: [
      ["Frais de gestion de la société", fraisSociete],
      ["Salaire brut du président", r.salaire.brut],
      ["Cotisations patronales et salariales (dont CSG-CRDS)", r.salaire.patronales + r.salaire.salariales + r.salaire.csgDeductible + r.salaire.csgNonDeductibleCrds],
      ["Impôt sur les sociétés", r.is],
      ["Dividendes versés", r.dividendes],
      ["Prélèvements sociaux sur dividendes (18,6 %)", r.psDividendes],
      ["Impôt sur le revenu (salaire + 12,8 % sur dividendes)", r.impotSalaire + r.irDividendes],
    ],
    alertes,
  };
}

// ---------- Tout simuler ----------

/** Chiffre d'affaires annuel à partir d'un TJM et d'un nombre de jours facturés. */
export function caDepuisTJM(tjm, jours) {
  return pos(tjm) * pos(jours);
}

export function simulerTout(entree) {
  const foyer = { parts: entree.parts || 1, couple: !!entree.couple, autresRevenus: entree.autresRevenus || 0 };
  return {
    micro: simulerMicro(entree, foyer),
    eurl: simulerEURL(entree, foyer),
    sasu: simulerSASU(entree, foyer),
  };
}

export function fmt(n) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
}
