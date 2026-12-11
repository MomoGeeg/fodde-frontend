// Exports du récapitulatif : Excel (xlsx) et PDF (impression du navigateur), comme à l'écran.
import { TIRET } from "@/lib/tresorerieFormats";
import { SUIVIS, nomEmploye } from "./commun";

const COLONNES = ["Employé", "Matricule", "Service", "À l'heure", "En retard", "Absent", "Justifié", "Ponctualité", "Suivi"];

const valeurs = (l) => [
  nomEmploye(l.employe),
  l.employe.matricule ?? TIRET,
  l.employe.service ?? TIRET,
  l.aLHeure,
  l.enRetard,
  l.absent,
  l.justifie,
  l.ponctualite == null ? TIRET : `${l.ponctualite} %`,
  SUIVIS[l.suivi]?.label ?? TIRET,
];

/** Lignes d'en-tête : titre, mois, filtres, état du mois. */
export function entete({ moisLibelle, filtres, etat }) {
  return [`Récapitulatif des présences · ${moisLibelle}`, `Filtres : ${filtres}`, `État : ${etat}`];
}

export async function exporterExcel({ lignes, entetes, fichier }) {
  const XLSX = await import("xlsx");
  const donnees = [...entetes.map((t) => [t]), [], COLONNES, ...lignes.map(valeurs)];
  const feuille = XLSX.utils.aoa_to_sheet(donnees);
  feuille["!cols"] = [28, 14, 22, 10, 10, 10, 10, 12, 20].map((wch) => ({ wch }));
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, feuille, "Récapitulatif");
  XLSX.writeFile(classeur, fichier);
}

const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function exporterPdf({ lignes, entetes }) {
  const fenetre = window.open("", "_blank");
  if (!fenetre) return false;
  const corps = lignes
    .map((l) => `<tr>${valeurs(l).map((v, i) => `<td${i >= 3 && i <= 7 ? ' class="n"' : ""}>${echapper(v)}</td>`).join("")}</tr>`)
    .join("");
  fenetre.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${echapper(entetes[0])}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: Inter, Arial, sans-serif; color: #1c2433; font-size: 11px; }
  h1 { font-size: 16px; margin: 0 0 4px; }
  p { margin: 0 0 2px; color: #5b6678; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 5px 6px; text-align: left; }
  th { font-size: 10px; color: #5b6678; }
  td.n { text-align: right; font-variant-numeric: tabular-nums; }
</style></head><body>
<h1>${echapper(entetes[0])}</h1>${entetes.slice(1).map((t) => `<p>${echapper(t)}</p>`).join("")}
<table><thead><tr>${COLONNES.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${corps}</tbody></table>
</body></html>`);
  fenetre.document.close();
  fenetre.focus();
  fenetre.print();
  return true;
}
