// ─────────────────────────────────────────────────────────────────────────────
// Départements et services de l'ONG, d'après l'organigramme.
// Le département se choisit d'abord, la liste des services ne montre ensuite que
// ceux de ce département. Le compte créé depuis une fiche reprend son service.
// ─────────────────────────────────────────────────────────────────────────────

export const DEPARTEMENTS = [
  { code: "DIRECTION", label: "Direction", services: ["Secrétariat exécutif"] },
  {
    code: "RAF",
    label: "Administration et finances",
    services: ["Administration et finances", "Secrétariat", "Comptabilité", "Logistique", "Ressources humaines"],
  },
  { code: "PROGRAMMES", label: "Programmes", services: ["Programmes", "Suivi-évaluation"] },
  {
    code: "RED_CAP_COM",
    label: "RED / CAP / COM",
    services: ["Éducation au développement", "Capitalisation", "Communication"],
  },
];

const CONNUS = new Set(DEPARTEMENTS.flatMap((d) => d.services));

/** Services d'un département (code DIRECTION, RAF, PROGRAMMES, RED_CAP_COM), vide si aucun. */
export const servicesDuDepartement = (code) => DEPARTEMENTS.find((d) => d.code === code)?.services ?? [];

/**
 * Options de la liste des services, limitée au département choisi. Une valeur déjà
 * enregistrée qui n'est pas dans la liste (saisie libre d'avant) reste proposée.
 */
export function OptionsServices({ valeur, departement }) {
  const services = servicesDuDepartement(departement);
  return (
    <>
      <option value="">Choisir…</option>
      {valeur && !CONNUS.has(valeur) && <option value={valeur}>{valeur}</option>}
      {services.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </>
  );
}
