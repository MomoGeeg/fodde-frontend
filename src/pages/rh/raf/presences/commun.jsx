// Éléments partagés par les pages Présences de l'espace RAF.
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TIRET } from "@/lib/tresorerieFormats";
import { Pastille } from "../commun";

export const STATUTS = {
  A_L_HEURE: { label: "À l'heure", fond: "#e8f2e1", texte: "#3d6726", plein: "#4a7c2f" },
  EN_RETARD: { label: "En retard", fond: "#fdf0e1", texte: "#8a4b0f", plein: "#c9932a" },
  ABSENT: { label: "Absent", fond: "#fbe7e4", texte: "#a33a2b", plein: "#c0392b" },
  JUSTIFIE: { label: "Justifié", fond: "#e3eef2", texte: "#2b5866", plein: "#3d7a8c" },
};

export const SUIVIS = {
  A_SUIVRE: { label: "À suivre", fond: "#fbe7e4", texte: "#a33a2b" },
  ABSENT_TOUT_LE_MOIS: { label: "Absent tout le mois", fond: "#e3eef2", texte: "#2b5866" },
  NORMAL: { label: "Normal", fond: "#eef1f5", texte: "#5b6678" },
};

export function PastilleStatut({ statut }) {
  const s = STATUTS[statut];
  if (!s) return <span className="text-[#5b6678]">{TIRET}</span>;
  return <Pastille fond={s.fond} texte={s.texte}>{s.label}</Pastille>;
}

/** « 08:31 » depuis « 08:31:00 », « 08:31 » ou [8, 31]. */
export function heure(h) {
  if (h == null) return TIRET;
  if (Array.isArray(h)) return `${String(h[0]).padStart(2, "0")}:${String(h[1] ?? 0).padStart(2, "0")}`;
  return String(h).slice(0, 5);
}

const aujourdhuiIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const aujourdhui = aujourdhuiIso;
export const moisCourant = () => aujourdhuiIso().slice(0, 7);

const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** « Jeudi 10 décembre 2026 ». */
export const jourLong = (iso) =>
  majuscule(new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));

/** « mar. 4 nov. ». */
export const jourCourt = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

/** « Novembre 2026 » depuis « 2026-11 ». */
export const moisLong = (m) =>
  majuscule(new Date(`${m}-01T00:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));

/** « novembre » depuis « 2026-11 ». */
export const nomDuMois = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("fr-FR", { month: "long" });

export function jourVoisin(iso, pas) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + pas);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function moisVoisin(m, pas) {
  const d = new Date(`${m}-01T00:00:00`);
  d.setMonth(d.getMonth() + pas);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Barre ‹ libellé › ; la flèche suivante est désactivée au-delà d'aujourd'hui. */
export function Navigation({ libelle, precedent, suivant, suivantPossible }) {
  const bouton =
    "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d6dce5] bg-white hover:bg-[#f5f6f8] disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex items-center gap-3">
      <button type="button" aria-label="Précédent" onClick={precedent} className={bouton}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[13rem] text-center text-[17px] font-bold text-[#1a1a1a]">{libelle}</span>
      <button type="button" aria-label="Suivant" onClick={suivant} disabled={!suivantPossible} className={bouton}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Fil d'Ariane avec liens : [{ libelle, to }] ; le dernier n'est pas un lien. */
export function FilAriane({ etapes }) {
  return (
    <p className="text-[13px] text-[#5b6678]">
      {etapes.map((e, i) => (
        <span key={e.libelle}>
          {i > 0 && " › "}
          {e.to ? (
            <Link to={e.to} className="hover:text-[#1a1a1a] hover:underline">
              {e.libelle}
            </Link>
          ) : (
            e.libelle
          )}
        </span>
      ))}
    </p>
  );
}

export const boutonContour =
  "inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#d6dce5] bg-white px-4 text-sm font-semibold text-[#1a1a1a] hover:bg-[#f5f6f8]";

export const selectFiltre =
  "h-10 rounded-[10px] border border-[#d6dce5] bg-white px-3 text-sm text-[#1a1a1a] outline-none focus:border-[#4a7c2f]";

/** Segments « Tous (39) | À l'heure (20) … » ; le segment actif est noir. */
export function Segments({ options, valeur, changer }) {
  return (
    <div className="inline-flex flex-wrap rounded-[10px] border border-[#d6dce5] bg-white p-1">
      {options.map((o) => (
        <button
          key={o.cle}
          type="button"
          onClick={() => changer(o.cle)}
          className={`h-8 rounded-lg px-3 text-[13px] font-semibold ${
            valeur === o.cle ? "bg-[#1a1a1a] text-white" : "text-[#5b6678] hover:text-[#1a1a1a]"
          }`}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ page, pages, changer }) {
  if (pages <= 1) return null;
  const bouton = "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-semibold";
  return (
    <div className="flex items-center justify-end gap-1">
      <button type="button" aria-label="Page précédente" disabled={page === 1} onClick={() => changer(page - 1)} className={`${bouton} border border-[#d6dce5] bg-white disabled:opacity-40`}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => changer(n)}
          className={`${bouton} ${n === page ? "bg-[#4a7c2f] text-white" : "border border-[#d6dce5] bg-white text-[#1a1a1a] hover:bg-[#f5f6f8]"}`}
        >
          {n}
        </button>
      ))}
      <button type="button" aria-label="Page suivante" disabled={page === pages} onClick={() => changer(page + 1)} className={`${bouton} border border-[#d6dce5] bg-white disabled:opacity-40`}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export { nomComplet as nomEmploye } from "../formats";

/** Comparaison sans accents ni casse, pour la recherche. */
export const normaliser = (s) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
