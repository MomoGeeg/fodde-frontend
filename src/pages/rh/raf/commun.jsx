// Éléments partagés par les pages RH de l'espace RAF (maquettes du 09/12/2026).
import { Link } from "react-router-dom";
import { TIRET } from "@/lib/tresorerieFormats";
import { initiales } from "./formats";

export function EnTetePage({ page, titre, children }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[13px] text-[#5b6678]">Espace RAF › {page}</p>
        <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">{titre}</h1>
      </div>
      {children}
    </div>
  );
}

export function BoutonPrincipal({ to, onClick, children }) {
  const classe = "inline-flex h-11 items-center rounded-[10px] bg-[#4a7c2f] px-4 text-sm font-bold text-white hover:bg-[#3f6a28]";
  return to ? (
    <Link to={to} className={classe}>{children}</Link>
  ) : (
    <button type="button" onClick={onClick} className={classe}>{children}</button>
  );
}

export function Kpi({ libelle, valeur, note, couleurNote, bande }) {
  return (
    <div
      className="rounded-xl border border-[#e5e7eb] bg-white px-4 pb-10 pt-4"
      style={{ boxShadow: `inset 0 -24px 0 ${bande}` }}
    >
      <p className="text-sm text-[#1c2433]">{libelle}</p>
      <p className="mt-1 text-[30px] font-bold leading-tight text-[#1c2433] tabular-nums">{valeur ?? TIRET}</p>
      <p className="mt-1 text-xs font-semibold" style={{ color: couleurNote ?? "#5b6678" }}>{note}</p>
    </div>
  );
}

export function GrilleKpi({ children }) {
  return <div className="grid grid-cols-1 gap-3 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-4">{children}</div>;
}

export function Avatar({ personne }) {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8f0e3] text-xs font-bold text-[#3d6726]">
      {initiales(personne)}
    </span>
  );
}

export function Pastille({ fond, texte, children }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold" style={{ background: fond, color: texte }}>
      {children}
    </span>
  );
}

export function Chargement({ erreur }) {
  return (
    <div className="rounded-xl border border-[#e5e7eb] bg-white p-6 text-sm text-[#5b6678]">
      {erreur ? "Impossible de charger les données." : "Chargement…"}
    </div>
  );
}
