// Libellés, couleurs et formats des pages RH de l'espace RAF.
import { TIRET } from "@/lib/tresorerieFormats";

export const STATUTS_EMPLOYE = {
  EN_POSTE: { label: "En poste", fond: "#e8f0e3", texte: "#3d6726" },
  EN_CONGE: { label: "En congé", fond: "#fbf1dc", texte: "#8a6212" },
  SUSPENDU: { label: "Suspendu", fond: "#eef1f5", texte: "#5b6678" },
  SORTI: { label: "Sorti", fond: "#eef1f5", texte: "#5b6678" },
};

export const CONTRATS = { CDI: "CDI", CDD: "CDD", CONSULTANT: "Prestataire", VOLONTAIRE: "Volontaire", STAGIAIRE: "Stagiaire" };

/** « 30/06/2027 ». */
export const dateFr = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : TIRET);

/** Prénom puis nom ; « [Démo] Agent Comptable 2 » pour une fiche de démonstration. */
export const nomComplet = (p) => {
  const demo = (p?.nom ?? "").startsWith("[Démo]");
  return (demo ? [p.nom, p.prenom] : [p?.prenom, p?.nom]).filter(Boolean).join(" ") || TIRET;
};

/** Deux initiales, de deux mots, ou d'un mot et d'un chiffre (« A2 »). */
export function initiales(p) {
  const demo = (p?.nom ?? "").startsWith("[Démo]");
  const mots = (demo ? p?.prenom ?? "" : nomComplet(p)).replace(/[[\]]/g, "").split(/\s+/).filter(Boolean);
  if (!mots.length) return "?";
  if (mots.length === 1) return mots[0].slice(0, 2).toUpperCase();
  return (mots[0][0] + mots[mots.length - 1][0]).toUpperCase();
}

/** Classe de la date de fin de contrat : rouge si dépassée, moutarde dans les 30 jours. */
export function classeFinContrat(fin, aujourdhui) {
  if (!fin || !aujourdhui) return "text-[#1c2433]";
  if (fin < aujourdhui) return "font-bold text-[#a33a2b]";
  const limite = new Date(`${aujourdhui}T00:00:00`);
  limite.setDate(limite.getDate() + 30);
  return new Date(`${fin}T00:00:00`) <= limite ? "font-bold text-[#a86f0c]" : "text-[#1c2433]";
}

/** « 01/2025 ». */
export const moisAnnee = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : TIRET);

/** « Technicien · CDD jusqu'au 30/06/2027 ». */
export function resumeContrat(e) {
  if (!e) return "";
  const contrat = CONTRATS[e.typeContrat] ?? e.typeContrat;
  const fin = e.finContrat ? ` jusqu'au ${dateFr(e.finContrat)}` : "";
  return [e.poste, contrat ? `${contrat}${fin}` : null].filter(Boolean).join(" · ");
}
