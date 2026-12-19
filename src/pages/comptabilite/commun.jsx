// Éléments partagés par les pages de l'espace Comptabilité (maquettes du 19/12/2026).
import { FORMATS_PIECE, verifierPiece } from "@/api/pieces";
import { TIRET } from "@/lib/tresorerieFormats";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { TONS, decaler, libelleMois } from "./formats";

/** Page : fil d'Ariane, titre, boutons à droite. `fil` : [{label, to}] puis la page courante. */
export function Page({ fil = [], espace = "Espace Comptabilité", titre, actions, children }) {
  return (
    <div className="font-inter space-y-4 text-[#1c2433]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[13px] text-[#5b6678]">
            {[{ label: espace }, ...fil].map((f, i) => (
              <span key={f.label}>
                {i > 0 && " › "}
                {f.to ? <Link to={f.to} className="text-[#3d6726] underline">{f.label}</Link> : f.label}
              </span>
            ))}
          </p>
          <h1 className="text-[28px] font-bold leading-tight text-[#1a1a1a]">{titre}</h1>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Carte({ titre, droite, className = "", children }) {
  return (
    <section className={`min-w-0 rounded-xl border border-[#e5e7eb] bg-white p-4 ${className}`}>
      {(titre || droite) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-base font-semibold">{titre}</h2>
          {droite}
        </div>
      )}
      {children}
    </section>
  );
}

const BOUTONS = {
  principal: "bg-[#4a7c2f] font-bold text-white hover:bg-[#3f6a28]",
  secondaire: "border border-[#d6dce5] bg-white font-semibold text-[#1a1a1a] hover:bg-[#f7f8fa]",
  danger: "bg-[#a33a2b] font-bold text-white hover:bg-[#8c3024]",
};

export function Bouton({ ton = "principal", petit = false, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
        petit ? "h-8 rounded-lg px-3 text-[13px] font-semibold" : "h-11 rounded-[10px] px-4 text-sm"
      } ${BOUTONS[ton]} ${className}`}
    />
  );
}

export const LienVert = ({ className = "", ...props }) => (
  <button type="button" {...props} className={`text-[13px] font-semibold text-[#3d6726] underline ${className}`} />
);

/** Carte chiffre : blanc à coins arrondis posé sur une bande de couleur de 24 px. */
export function Kpi({ libelle, valeur, note, ton, bande }) {
  return (
    <div className="rounded-xl pb-6" style={{ background: bande }}>
      <div className="h-full rounded-xl border border-[#e5e7eb] bg-white px-4 pb-4 pt-4">
        <p className="text-sm">{libelle}</p>
        <p className="mt-1 text-[30px] font-bold leading-tight text-[#1a1a1a] tabular-nums">{valeur ?? TIRET}</p>
        <p className="mt-1 text-xs font-semibold" style={{ color: (TONS[ton] ?? TONS.gris).texte }}>{note}</p>
      </div>
    </div>
  );
}

export const GrilleKpi = ({ children }) => (
  <div className="grid grid-cols-1 gap-3.5 min-[768px]:grid-cols-2 min-[1200px]:grid-cols-4">{children}</div>
);

export function Pastille({ ton = "gris", className = "", children }) {
  const t = TONS[ton];
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${className}`} style={{ background: t.fond, color: t.texte }}>
      {children}
    </span>
  );
}

/** Onglets soulignés avec compteur. options : [{cle, label, nombre}]. */
export function Onglets({ options, valeur, changer, filet = true }) {
  return (
    <div role="tablist" className={`flex gap-[18px] overflow-x-auto ${filet ? "mb-2 border-b border-[#f0f2f6]" : ""}`}>
      {options.map((o) => (
        <button
          key={o.cle}
          type="button"
          role="tab"
          aria-selected={valeur === o.cle}
          onClick={() => changer(o.cle)}
          className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 py-2 text-sm ${
            valeur === o.cle ? "border-[#4a7c2f] font-semibold text-[#3d6726]" : "border-transparent text-[#1c2433] hover:text-[#3d6726]"
          }`}
        >
          {o.label}
          <span className="rounded-full bg-[#eef1f5] px-1.5 text-[11px] font-semibold leading-4 text-[#5b6678] tabular-nums">{o.nombre ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

/** Choix exclusif de 34 px ; l'option active est noire. options : [{cle, label}]. */
export function Segments({ options, valeur, changer, libelle }) {
  return (
    <div role="group" aria-label={libelle} className="inline-flex h-[34px] max-w-full overflow-x-auto rounded-lg border border-[#d6dce5] bg-white">
      {options.map((o) => (
        <button
          key={o.cle}
          type="button"
          aria-pressed={valeur === o.cle}
          onClick={() => changer(o.cle)}
          className={`whitespace-nowrap px-3 text-[13px] ${valeur === o.cle ? "bg-[#1a1a1a] font-semibold text-white" : "text-[#1c2433] hover:bg-[#f7f8fa]"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Tableau 13 px. colonnes : [{label, droite, className}] ; un enfant par ligne (<Ligne>). */
export function Tableau({ colonnes, vide, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-[#e5e7eb]">
            {colonnes.map((c, i) => (
              <th key={c.label || i} className={`whitespace-nowrap px-2 py-2.5 font-medium text-[#5b6678] ${c.droite ? "text-right" : "text-left"} ${c.className ?? ""}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {vide ? (
            <tr>
              <td colSpan={colonnes.length} className="px-2 py-8 text-center text-[#5b6678]">{vide}</td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Ligne de tableau ; cliquable entière si `onClick`. */
export function Ligne({ onClick, className = "", children }) {
  return (
    <tr
      className={`border-b border-[#f0f2f6] ${onClick ? "cursor-pointer hover:bg-[#f7f8fa]" : ""} ${className}`}
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === "Enter" && e.target === e.currentTarget && onClick() : undefined}
    >
      {children}
    </tr>
  );
}

export const Cellule = ({ droite, gras, gris, className = "", children }) => (
  <td className={`px-2 py-2.5 ${droite ? "whitespace-nowrap text-right tabular-nums" : ""} ${gras ? "font-semibold" : ""} ${gris ? "text-[#5b6678]" : ""} ${className}`}>
    {children ?? TIRET}
  </td>
);

/** Deux niveaux dans une cellule : libellé puis détail gris 12 px. */
export const Double = ({ haut, bas, gras = false, className = "" }) => (
  <>
    <span className={`block ${gras ? "font-semibold" : ""} ${className}`}>{haut || TIRET}</span>
    <span className="block text-xs text-[#5b6678]">{bas || TIRET}</span>
  </>
);

export const PointCompte = ({ couleur }) => <span className="mr-2 inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: couleur }} />;

/** ‹ Novembre 2026 › ; mois au format « 2026-11 ». */
export function NavMois({ mois, changer }) {
  const bouton = "flex h-9 w-9 items-center justify-center rounded-lg border border-[#d6dce5] bg-white text-base hover:bg-[#f7f8fa]";
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={bouton} aria-label="Mois précédent" onClick={() => changer(decaler(mois, -1))}>‹</button>
      <span className="min-w-[140px] text-center text-[18px] font-semibold">{libelleMois(mois)}</span>
      <button type="button" className={bouton} aria-label="Mois suivant" onClick={() => changer(decaler(mois, 1))}>›</button>
    </div>
  );
}

// ── Fenêtres et formulaires ──────────────────────────────────────────────────

/** Fenêtre centrée de 560 px ; Échap ou × pour fermer. */
export function Fenetre({ titre, fermer, action, libelleAction, inactif, children }) {
  useEffect(() => {
    const touche = (e) => e.key === "Escape" && fermer();
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermer]);
  return (
    <div className="font-inter fixed inset-0 z-50 flex lg:left-[248px] items-start justify-center overflow-y-auto bg-[rgba(26,26,26,0.25)] p-4 sm:py-20" role="dialog" aria-modal="true" aria-label={titre}>
      <form
        className="w-full max-w-[560px] rounded-[14px] bg-white p-6 text-[#1c2433] shadow-[0_16px_40px_rgba(26,26,26,0.18)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!inactif) action();
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#1a1a1a]">{titre}</h2>
          <button type="button" onClick={fermer} aria-label="Fermer" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e5e7eb] text-base hover:bg-[#f7f8fa]">×</button>
        </div>
        <div className="space-y-4">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <Bouton ton="secondaire" onClick={fermer}>Annuler</Bouton>
          <Bouton type="submit" disabled={inactif}>{libelleAction}</Bouton>
        </div>
      </form>
    </div>
  );
}

const CHAMP = "block h-10 w-full rounded-lg border border-[#d6dce5] bg-white px-3 text-sm text-[#1c2433] focus:border-[#4a7c2f] focus:outline-none disabled:bg-[#f5f6f8]";

export function Champ({ libelle, className = "", children }) {
  return (
    <label className={`block text-[13px] font-semibold ${className}`}>
      {libelle}
      <div className="mt-1.5 font-normal">{children}</div>
    </label>
  );
}

export const Saisie = ({ className = "", ...props }) => <input {...props} className={`${CHAMP} ${className}`} />;

export const Liste = ({ className = "", children, ...props }) => (
  <select {...props} className={`${CHAMP} ${className}`}>{children}</select>
);

/** Montant : chiffres groupés par milliers, suffixe F. `valeur` est une suite de chiffres. */
export function Montant({ valeur, changer, className = "", ...props }) {
  return (
    <span className="relative block">
      <Saisie
        inputMode="numeric"
        {...props}
        value={valeur === "" || valeur == null ? "" : Number(valeur).toLocaleString("fr-FR").replace(/\s/g, " ")}
        onChange={(e) => changer(e.target.value.replace(/\D/g, "").slice(0, 13))}
        className={`pr-8 tabular-nums ${className}`}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[#5b6678]">F</span>
    </span>
  );
}

/** Zone de dépôt d'une pièce (PDF, JPG, PNG, 10 Mo). */
export function Depot({ libelle, fichier, changer }) {
  const entree = useRef(null);
  const [survol, setSurvol] = useState(false);
  const recevoir = (f) => {
    if (!f) return;
    const erreur = verifierPiece(f);
    if (erreur) toast.error(erreur);
    else changer(f);
  };
  return (
    <div className="text-[13px] font-semibold">
      {libelle}
      <button
        type="button"
        onClick={() => entree.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSurvol(false);
          recevoir(e.dataTransfer.files?.[0]);
        }}
        className={`mt-1.5 flex h-[66px] w-full items-center justify-center gap-1 rounded-[10px] border border-dashed px-3 text-[13px] font-normal ${
          survol ? "border-[#4a7c2f] bg-[#f3f8ef]" : "border-[#d6dce5]"
        }`}
      >
        {fichier ? (
          <span className="truncate font-semibold text-[#3d6726]">{fichier.name}</span>
        ) : (
          <>
            <span className="text-[#5b6678]">Déposer le fichier ou</span>
            <span className="font-semibold text-[#3d6726]">parcourir</span>
          </>
        )}
      </button>
      <input ref={entree} type="file" accept={FORMATS_PIECE} className="hidden" aria-label={libelle} onChange={(e) => recevoir(e.target.files?.[0])} />
    </div>
  );
}

/** Étapes verticales : pastille verte cochée, cercle moutarde (en cours, si `moutarde`) ou cercle gris. */
export function Etapes({ etapes }) {
  return (
    <ol className="space-y-3">
      {etapes.map((e) => (
        <li key={e.libelle} className="flex gap-2.5">
          {e.etat === "FAIT" ? (
            <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#4a7c2f] text-xs font-bold text-white">✓</span>
          ) : (
            <span className={`h-[22px] w-[22px] shrink-0 rounded-full border-2 ${e.moutarde ? "border-[#c9932a] bg-[#fbf1dc]" : "border-[#d6dce5]"}`} />
          )}
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{e.libelle}</span>
            <span className="block text-xs text-[#5b6678]">{e.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Ligne « document … Voir / Ajouter ». */
export const LigneDocument = ({ nom, action, onClick }) => (
  <li className="flex items-center justify-between gap-3 text-[13px]">
    <span className="min-w-0 break-words">{nom}</span>
    <LienVert onClick={onClick}>{action}</LienVert>
  </li>
);

export function Attente({ requete }) {
  return (
    <Carte className="text-sm text-[#5b6678]">
      {requete?.isError ? "Impossible de charger les données." : "Chargement…"}
    </Carte>
  );
}
