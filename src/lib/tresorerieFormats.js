// Couleurs et formats partagés par les pages Trésorerie et Plan de trésorerie.
// Pas de tiret long à l'écran : « - » pour une valeur absente.

export const C = {
  vert: "#4a7c2f",
  vertClair: "#6aab3f",
  vertTexte: "#3d6726",
  moutarde: "#c9932a",
  bleuGris: "#3d7a8c",
  rouge: "#c0392b",
  rougeTexte: "#a33a2b",
  noir: "#1a1a1a",
  encre: "#1c2433",
  gris: "#5b6678",
  grille: "#eef1f5",
  axe: "#9ca3af",
};
export const TIRET = "-";
export const MOINS = "−";
export const ESPACE = " ";
export const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
export const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// ── Formats ──────────────────────────────────────────────────────────────────

export const nombre = (n, decimales = 0) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })
    .format(n)
    .replace(/\s/g, ESPACE);
/** Montant en francs, chiffres groupés par milliers : 41 200 000 F. */
export const francs = (v) => (v == null ? TIRET : `${nombre(Number(v))}${ESPACE}F`);
/** Millions avec une décimale : « 86,4 » */
export const m1 = (v) => (v == null ? TIRET : nombre(Number(v) / 1_000_000, 1));
/** Millions signés : « +2,5 », « −0,9 » */
export const signe = (v) => {
  const x = Math.round((Number(v) / 1_000_000) * 10) / 10;
  return `${x < 0 ? MOINS : "+"}${nombre(Math.abs(x), 1)}`;
};
export const date = (iso) => (iso ? new Date(`${iso}T00:00:00`) : null);
export const jourMois = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : TIRET);
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** « 07 - 13 déc. » ; « 28 déc. - 03 janv. » si la semaine change de mois. */
export const libelleSemaine = (debut, fin) => {
  const a = date(debut);
  const b = date(fin);
  if (!a || !b) return TIRET;
  const j = (d) => String(d.getDate()).padStart(2, "0");
  return a.getMonth() === b.getMonth()
    ? `${j(a)} - ${j(b)} ${MOIS_COURTS[b.getMonth()]}`
    : `${j(a)} ${MOIS_COURTS[a.getMonth()]} - ${j(b)} ${MOIS_COURTS[b.getMonth()]}`;
};
export const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const graduations = (haut, pas) => Array.from({ length: Math.floor(haut / pas) + 1 }, (_, i) => i * pas);
export const plafondAxe = (max, minimum, pas) => Math.max(minimum, Math.ceil(max / pas) * pas);
