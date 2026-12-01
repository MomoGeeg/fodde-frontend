import { Link } from "react-router-dom";

/**
 * Carte d'un chiffre clé. La précision (detail) s'affiche dans une bande colorée en bas :
 * vert FODDE par défaut, laterite quand le chiffre demande une action.
 */
export function Carte({ libelle, valeur, detail, chargement, lien, alerte = false }) {
  // La bande est toujours là, même sans précision : la couleur reste la même sur toutes les cartes.
  // Les couleurs en alternance viennent de la classe grille-cartes (index.css).
  const contenu = (
    <>
      <div className="p-4">
        <p className="text-[13px] font-medium text-gray-600">{libelle}</p>
        <p className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums ${alerte && !chargement ? "text-laterite" : "text-encre"}`}>
          {chargement ? "…" : valeur}
        </p>
      </div>
      <p
        className={`bande px-4 py-1.5 text-xs font-medium tabular-nums text-white ${alerte ? "bande-alerte bg-laterite" : "bg-primary"}`}
      >
        {detail && !chargement ? detail : " "}
      </p>
    </>
  );
  const classe = "flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-filet";
  return lien ? (
    <Link to={lien} className={`${classe} block transition-shadow hover:shadow-md`}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

/** Bloc titré de tableau de bord, avec un lien facultatif en haut à droite. */
export function Bloc({ titre, lien, libelleLien, children, className = "" }) {
  return (
    <section className={`overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-filet ${className}`}>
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
