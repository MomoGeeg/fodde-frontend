// Répartition du budget d'un projet en rubriques : au plus 90 % du budget,
// les 10 % restants sont gardés pour les imprévus.

export const RUBRIQUES = [
  ["salaires", "Salaires"],
  ["activites", "Activités"],
  ["achats", "Achats"],
  ["carburant", "Carburant"],
];
export const PART_RUBRIQUES = 0.9;

export const RUBRIQUES_VIDES = { salaires: "", activites: "", achats: "", carburant: "" };

export const nombre = (v) => (v === "" || v == null ? 0 : Number(v));

export const totalRubriques = (v) => RUBRIQUES.reduce((s, [cle]) => s + nombre(v[cle]), 0);
export const plafondRubriques = (budget) => nombre(budget) * PART_RUBRIQUES;

/** Montants à envoyer à l'API (rubrique vide : non renseignée). */
export const versApi = (v) =>
  Object.fromEntries(RUBRIQUES.map(([cle]) => [cle, v[cle] === "" || v[cle] == null ? null : Number(v[cle])]));
