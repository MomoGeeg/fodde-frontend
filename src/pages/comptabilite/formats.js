// Libellés, couleurs et dates de l'espace Comptabilité.
import { MOIS_LONGS, TIRET, iso, majuscule } from "@/lib/tresorerieFormats";

export const TONS = {
  gris: { fond: "#eef1f5", texte: "#5b6678" },
  bleu: { fond: "#e3eef1", texte: "#2c5f6d" },
  moutarde: { fond: "#fbf1dc", texte: "#8a6212" },
  vert: { fond: "#e8f0e3", texte: "#3d6726" },
  rouge: { fond: "#fbe7e4", texte: "#a33a2b" },
};

export const STATUTS_APPEL = {
  BROUILLON: { label: "Brouillon", ton: "gris" },
  VALIDATION_RAF: { label: "Validation RAF", ton: "bleu" },
  VALIDATION_RP: { label: "Validation RP", ton: "bleu" },
  VALIDE: { label: "Validé · à payer", ton: "moutarde" },
  DECAISSE_PARTIEL: { label: "Validé · à payer", ton: "moutarde" },
  DECAISSE: { label: "Décaissé", ton: "vert" },
  REJETE: { label: "Renvoyé", ton: "rouge" },
};

export const STATUTS_BON = {
  EN_VALIDATION: { label: "En validation", ton: "gris" },
  EMIS: { label: "Émis", ton: "bleu" },
  LIVRE: { label: "Livré", ton: "moutarde" },
  FACTURE: { label: "Facturé", ton: "moutarde" },
  PAYE: { label: "Payé", ton: "vert" },
};

export const MODES = { ESPECES: "Espèces", CHEQUE: "Chèque", VIREMENT: "Virement" };

/** « 11/12/2026 ». */
export const dateFr = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : TIRET);

export const aujourdhui = () => iso(new Date());
export const moisCourant = () => aujourdhui().slice(0, 7);

/** « 2026-12 » décalé de n mois. */
export function decaler(mois, n) {
  const [a, m] = mois.split("-").map(Number);
  return iso(new Date(a, m - 1 + n, 1)).slice(0, 7);
}

/** « Décembre 2026 ». */
export const libelleMois = (mois) => `${majuscule(MOIS_LONGS[Number(mois.slice(5)) - 1])} ${mois.slice(0, 4)}`;

/** Premier et dernier jour d'un mois. */
export const bornes = (mois) => {
  const [a, m] = mois.split("-").map(Number);
  return { du: `${mois}-01`, au: iso(new Date(a, m, 0)) };
};

/** « Compte ChildFund », « Caisse du siège ». */
export const nomCompte = (c) => (c ? (c.type === "CAISSE" ? c.nom : `Compte ${c.nom}`) : TIRET);

export const ilYaJours = (n) => (n > 0 ? `il y a ${n} j` : "aujourd'hui");

/** Deux chiffres : « 01 ». */
export const rang = (n) => String(n).padStart(2, "0");

export const quantite = (q) => (q == null ? TIRET : Number(q).toLocaleString("fr-FR"));
export const majusculeInitiale = (s) => (s ? majuscule(s) : TIRET);
