// Paramètres 2027 utilisés par le simulateur.
// À mettre à jour chaque année (vérifier sur urssaf.fr, service-public.fr et impots.gouv.fr).
// Dernière vérification : 27/12/2026.
//
// À RECONTRÔLER AVANT MISE EN LIGNE (textes non publiés au 27/12/2026) :
// 1. IR : montants du texte adopté le 18/12/2026 (loi de finances 2027, article 2), en attente
//    de la décision du Conseil constitutionnel (affaire 2026-919 DC) et de la publication au Journal officiel.
// 2. IR.deduction10 : bornes calculées (2026 × 1,022), à remplacer par les montants officiels.
// 3. Taux de cotisations : inchangés par rapport à 2026 faute de texte contraire ; à revoir sur urssaf.fr
//    en janvier (y compris le taux micro Cipav).

export const ANNEE = 2027;

export const PASS = 48900; // Plafond annuel de la Sécurité sociale 2027 (arrêté du 18/11/2026, JO du 28/11/2026)

export const MICRO = {
  // Taux de cotisations sociales (en % du CA), CFP et versement libératoire (VL)
  activites: {
    bnc: { label: "Profession libérale non réglementée (BNC, SSI)", cotis: 0.256, cfp: 0.002, vl: 0.022, abattement: 0.34, plafondCA: 83600 },
    cipav: { label: "Profession libérale réglementée (BNC, Cipav)", cotis: 0.232, cfp: 0.002, vl: 0.022, abattement: 0.34, plafondCA: 83600 },
    bicServices: { label: "Prestation de services commerciale ou artisanale (BIC)", cotis: 0.212, cfp: 0.002, vl: 0.017, abattement: 0.5, plafondCA: 83600 },
    bicVente: { label: "Vente de marchandises (BIC)", cotis: 0.123, cfp: 0.001, vl: 0.01, abattement: 0.71, plafondCA: 203100 },
  },
  abattementMinimum: 305,
  // Seuils de franchise en base de TVA (année précédente) et seuils majorés (TVA due dès le dépassement)
  franchiseTVA: { services: 37500, vente: 85000, servicesMajore: 41250, venteMajore: 93500 },
};

// Cotisations des travailleurs non salariés (gérant majoritaire d'EURL / SARL), assiette unique.
export const TNS = {
  abattement: 0.26,
  abattementPlancher: 0.0176 * PASS,
  abattementPlafond: 1.3 * PASS,
  // Maladie-maternité : barème progressif par points (fraction du PASS -> taux), linéaire entre deux points
  maladie: [
    [0, 0], [0.2, 0], [0.4, 0.015], [0.6, 0.04], [1.1, 0.065], [2, 0.077], [3, 0.085],
  ],
  maladieAuDela3PASS: 0.065,
  indemnitesJournalieres: { taux: 0.005, plafond: 5 * PASS, assietteMin: 0.4 * PASS },
  // Retraite de base : 17,87 % jusqu'au PASS (17,15 % plafonné + 0,72 % déplafonné), puis 0,72 % seulement au-delà
  retraiteBase: { tauxPlafonne: 0.1715, tauxDeplafonne: 0.0072, assietteMin: 0.115 * PASS },
  retraiteComplementaire: { t1: 0.081, t2: 0.091, plafondT2: 4 * PASS },
  invaliditeDeces: { taux: 0.013, assietteMin: 0.115 * PASS },
  allocationsFamiliales: { debut: 1.1, fin: 1.4, taux: 0.031 },
  csgDeductible: 0.068,
  csgNonDeductible: 0.024,
  crds: 0.005,
  cfp: 0.0025 * PASS,
};

// Cotisations du président de SASU (assimilé salarié, sans assurance chômage), taux 2027.
// Taux pleins retenus (pas de taux réduits maladie / famille) : estimation prudente.
export const SALARIE = {
  patronal: {
    deplafonne: 0.13 /* maladie */ + 0.003 /* CSA */ + 0.0211 /* vieillesse */ + 0.0525 /* allocations familiales */
      + 0.007 /* AT/MP (activité de bureau, taux indicatif) */ + 0.00016 /* dialogue social */
      + 0.0055 /* formation professionnelle */ + 0.0068 /* taxe d'apprentissage */,
    plafonne: 0.0855 /* vieillesse */ + 0.001 /* FNAL < 50 salariés */,
    t1: 0.0472 + 0.0129, // Agirc-Arrco + CEG tranche 1
    t2: 0.1295 + 0.0162, // Agirc-Arrco + CEG tranche 2
    cet: 0.0021, // si salaire > PASS, sur la totalité (jusqu'à 8 PASS)
  },
  salarial: {
    deplafonne: 0.004,
    plafonne: 0.069,
    t1: 0.0315 + 0.0086,
    t2: 0.0864 + 0.0108,
    cet: 0.0014,
  },
  assietteCSG: 0.9825,
  csgDeductible: 0.068,
  csgNonDeductible: 0.024,
  crds: 0.005,
};

// Cotisation subsidiaire maladie (« taxe PUMa ») : possible si les revenus d'activité sont faibles
// et les revenus du capital élevés. Elle n'est pas calculée, seulement signalée.
export const PUMA = { seuilActivite: 0.2 * PASS, seuilCapital: 0.5 * PASS, tauxMax: 0.065 };

export const IS = { tauxReduit: 0.15, seuilTauxReduit: 42500, tauxNormal: 0.25 };

export const DIVIDENDES = { pfuIR: 0.128, prelevementsSociaux: 0.186 };

// Impôt sur le revenu : barème 2027 sur les revenus 2026 (LF 2027, texte adopté le 18/12/2026)
export const IR = {
  tranches: [
    [11855, 0], [30230, 0.11], [86438, 0.3], [185919, 0.41], [Infinity, 0.45],
  ],
  plafondDemiPart: 1847,
  decote: { seuilSeul: 2022, seuilCouple: 3343, montantSeul: 915, montantCouple: 1513, taux: 0.4525 },
  deduction10: { min: 520, max: 14875 },
};

export const SOURCES = [
  { label: "Plafond de la Sécurité sociale 2027 (legifrance.gouv.fr)", url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055159295" },
  { label: "Taux de cotisations du micro-entrepreneur (service-public.fr)", url: "https://entreprendre.service-public.gouv.fr/vosdroits/F36232" },
  { label: "Taux micro et CFP (urssaf.fr)", url: "https://www.autoentrepreneur.urssaf.fr/portail/accueil/sinformer-sur-le-statut/lessentiel-du-statut.html" },
  { label: "Cotisations des indépendants (urssaf.fr)", url: "https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-ac-plnr.html" },
  { label: "Taux du régime général (cleiss.fr)", url: "https://www.cleiss.fr/docs/cotisations/france.html" },
  // À remplacer par le lien Légifrance de la loi une fois publiée.
  { label: "Barème de l'impôt 2027, loi de finances adoptée (assemblee-nationale.fr)", url: "https://www.assemblee-nationale.fr/dyn/17/textes/l17t0413_texte-adopte-provisoire.pdf" },
];
