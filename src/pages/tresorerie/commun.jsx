// Composants partagés par les pages Trésorerie et Plan de trésorerie (cartes, légendes, segments).
import {  } from "@/lib/tresorerieFormats";

// ── Éléments communs ─────────────────────────────────────────────────────────

export function Carte({ className = "", children }) {
  return <section className={`rounded-xl border border-[#e5e7eb] bg-white p-4 ${className}`}>{children}</section>;
}

export function EnTeteCarte({ titre, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-[17px] font-semibold text-[#1c2433]">{titre}</h2>
      {children}
    </div>
  );
}

export function Legende({ items, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-[#5b6678] ${className}`}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          {it.forme === "carre" && <span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: it.couleur }} />}
          {it.forme === "trait" && (
            <span className="inline-block w-3.5 rounded-full" style={{ background: it.couleur, height: it.epais ? 3 : 2 }} />
          )}
          {it.forme === "pointille" && (
            <svg width="18" height="4" aria-hidden="true">
              <line x1="0" x2="18" y1="2" y2="2" stroke={it.couleur} strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}


export function Segments({ options, valeur, changer, libelle }) {
  return (
    <div role="group" aria-label={libelle} className="inline-flex h-[34px] overflow-hidden rounded-lg border border-[#d6dce5]">
      {options.map((o, i) => (
        <button
          key={o.cle}
          type="button"
          onClick={() => changer(o.cle)}
          aria-pressed={valeur === o.cle}
          className={`px-3 text-sm ${i ? "border-l border-[#d6dce5]" : ""} ${
            valeur === o.cle ? "bg-[#1a1a1a] font-bold text-white" : "bg-white text-[#1c2433] hover:bg-[#f5f6f8]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

