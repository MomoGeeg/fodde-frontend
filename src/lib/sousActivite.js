// Libellés, formats et onglets communs à la liste et à la fiche des sous-activités.

export const STATUTS_SA = {
  SOUMISE: { label: "À valider", classe: "bg-orange-50 text-orange-700" },
  VALIDEE_RP: { label: "Chez la RAF", classe: "bg-slate-100 text-slate-700" },
  VALIDEE_RAF: { label: "Validée", classe: "bg-green-50 text-green-700" },
  RENVOYEE: { label: "Renvoyée", classe: "bg-red-50 text-red-700" },
  PLANIFIEE: { label: "Planifiée", classe: "bg-gray-100 text-gray-600" },
};

export const ONGLETS_SA = [
  { cle: "A_VALIDER", label: "À valider", compteur: "aValider" },
  { cle: "CHEZ_RAF", label: "Chez la RAF", compteur: "chezRaf" },
  { cle: "VALIDEES", label: "Validées", compteur: "validees" },
  { cle: "RENVOYEES", label: "Renvoyées", compteur: "renvoyees" },
  { cle: "TOUTES", label: "Toutes", compteur: "toutes" },
];

const nombreFr = (n) => new Intl.NumberFormat("fr-SN").format(n);

export const montantSA = (n) => (n == null ? "·" : `${nombreFr(n)} F`);

export const nombreSA = (n) => (n == null ? "·" : nombreFr(n));

/** « 09/12 » à partir d'une date AAAA-MM-JJ, sans décalage de fuseau. */
export const jourMois = (iso) => {
  if (!iso) return "·";
  const [, m, j] = iso.split("-");
  return `${j}/${m}`;
};

/** « 09/12/2026 » à partir d'une date AAAA-MM-JJ. */
export const dateLongue = (iso) => {
  if (!iso) return "·";
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
};

/** « 29/11/2026 à 10:12 » à partir d'une date-heure AAAA-MM-JJTHH:MM. */
export const dateHeure = (iso) => {
  if (!iso) return "·";
  const d = new Date(iso);
  return `${d.toLocaleDateString("fr-FR")} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
};

/** Nombre de jours entiers depuis une date-heure. */
export const joursDepuis = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

export const ilYA = (iso) => {
  if (!iso) return "·";
  const jours = joursDepuis(iso);
  return jours < 1 ? "aujourd'hui" : `il y a ${jours} j`;
};

/** Mois AAAA-MM au libellé « Décembre 2026 ». */
export const libelleMois = (aaaaMm) => {
  const [a, m] = aaaaMm.split("-");
  const texte = new Date(Number(a), Number(m) - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
};

/** Mois de la période : de janvier 2026 à décembre 2027. */
export const moisDisponibles = () => {
  const liste = [];
  for (let a = 2026; a <= 2027; a += 1) {
    for (let m = 1; m <= 12; m += 1) liste.push(`${a}-${String(m).padStart(2, "0")}`);
  }
  return liste;
};

/** Mois courant AAAA-MM, pour le filtre par défaut. */
export const moisCourant = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** Extension en majuscules d'un nom de fichier (PDF, XLSX…). */
export const typeFichier = (nom) => {
  const i = nom.lastIndexOf(".");
  return i < 0 ? "Fichier" : nom.slice(i + 1).toUpperCase();
};

export const tailleKo = (octets) => (octets == null ? "·" : `${Math.round(octets / 1024)} Ko`);
