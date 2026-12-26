// Liens d'affiliation affichés sur les pages comparatifs et guides.
// Une catégorie sans offre n'affiche rien. Pour ajouter un partenaire, ajouter un objet dans « offres » :
//   { nom: "Nom du partenaire", url: "https://lien-d-affiliation-fourni-par-le-partenaire", accroche: "phrase courte" }
// puis relancer : node scripts/generer-site.js
export const PARTENAIRES = {
  "banque-pro": {
    titre: "Ouvrir un compte bancaire professionnel",
    intro: "Une société (EURL, SASU) doit avoir un compte bancaire à son nom pour déposer le capital. En micro-entreprise, un compte dédié devient obligatoire au-delà de 10 000 € de chiffre d'affaires deux années de suite.",
    offres: [
      { nom: "Qonto", url: "https://lb.affilae.com/r/?p=5ce4f2a2b6302009e29d84f3&af=3771&lp=https%3A%2F%2Fqonto.com%2Ffr%3Futm_medium%3Daffilaefr%26utm_source%3Daffiliate%26utm_campaign%3Dje-touche-combien", accroche: "compte professionnel 100 % en ligne pour indépendants et sociétés, avec cartes, facturation et outils de gestion intégrés" },
      { nom: "Shine", url: "https://www.shine.fr/?utm_source=affiliation&utm_medium=affilae&utm_campaign=je-touche-combien&ae=2651", accroche: "compte professionnel en ligne pour indépendants et sociétés, avec accompagnement possible pour le dépôt de capital et la création de société" },
    ],
  },
  "comptable-en-ligne": {
    titre: "Trouver un expert-comptable en ligne",
    intro: "En EURL ou en SASU, la comptabilité et les comptes annuels sont obligatoires. Un expert-comptable en ligne coûte généralement moins cher qu'un cabinet traditionnel.",
    offres: [
      { nom: "Keobiz", url: "https://www.keobiz.fr/programme-affiliation-keobiz-2/?utm_campaign=affilie1046&utm_medium=lp&utm_source=affilie&ae=1046", accroche: "cabinet d'expertise comptable qui accompagne indépendants et sociétés, avec un suivi en ligne" },
    ],
  },
  "creation-societe": {
    titre: "Créer sa société en ligne",
    intro: "Statuts, annonce légale, immatriculation : des services en ligne s'occupent des formalités de création d'une EURL ou d'une SASU.",
    offres: [],
  },
  "logiciel-facturation": {
    titre: "Logiciel de facturation",
    intro: "Factures, suivi du chiffre d'affaires et des plafonds : un logiciel de facturation simplifie la gestion d'une micro-entreprise.",
    offres: [
      { nom: "Shine Facture", url: "https://www.shine.fr/lp/outil-facturation-gratuit/?utm_source=affilae&utm_medium=affiliation&utm_campaign=je-touche-combien&utm_content=2652&ae=2652", accroche: "logiciel de facturation pour indépendants, avec une offre gratuite pour créer devis et factures" },
    ],
  },
};
