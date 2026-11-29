import { Link } from "react-router-dom";

/** Carte d'un chiffre clé de tableau de bord. */
export function Carte({ libelle, valeur, detail, chargement, lien, alerte = false }) {
  const contenu = (
    <>
      <p className="text-[13px] text-gray-600">{libelle}</p>
      <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${alerte && !chargement ? "text-laterite" : "text-encre"}`}>
        {chargement ? "…" : valeur}
      </p>
      {detail && !chargement && <p className="text-xs text-gray-500 tabular-nums">{detail}</p>}
    </>
  );
  const classe = "rounded-xl border border-filet bg-white p-4";
  return lien ? (
    <Link to={lien} className={`${classe} block transition-colors hover:border-primary/50`}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

/** Bloc titré de tableau de bord, avec un lien facultatif en haut à droite. */
export function Bloc({ titre, lien, libelleLien, children, className = "" }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-filet bg-white ${className}`}>
      <div className="flex items-center justify-between border-b border-filet px-4 py-3">
        <h2 className="text-[15px] font-semibold text-encre">{titre}</h2>
        {lien && (
          <Link to={lien} className="text-xs font-medium text-primary hover:underline">
            {libelleLien}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Message d'un bloc vide ou en chargement. */
export function Vide({ children }) {
  return <p className="px-4 py-6 text-sm text-gray-500">{children}</p>;
}
