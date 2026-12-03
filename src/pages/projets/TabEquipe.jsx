import { FONCTIONS, useEquipeProjet } from "@/api/equipeProjet";

/** Équipe du projet, constituée par la RH : lecture seule pour les responsables. */
export default function TabEquipe({ projet }) {
  const { data: membres = [], isLoading, isError } = useEquipeProjet(projet.id);

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-6 py-4">
        <h3 className="text-sm font-semibold text-gray-700">Équipe du projet ({membres.length})</h3>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-5 w-64 animate-pulse rounded bg-gray-200" />
          ))}
        </div>
      ) : isError ? (
        <p className="px-6 py-8 text-center text-sm text-red-600">Équipe indisponible</p>
      ) : membres.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-gray-400">Aucun membre</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="px-6 py-3">Nom</th>
              <th className="px-6 py-3">Poste</th>
              <th className="px-6 py-3">Fonction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {membres.map((m) => (
              <tr key={m.employeId}>
                <td className="px-6 py-3 font-medium text-gray-900">
                  {m.prenom} {m.nom}
                </td>
                <td className="px-6 py-3 text-gray-700">{m.poste || "Non renseigné"}</td>
                <td className="px-6 py-3 text-gray-600">{FONCTIONS[m.fonction] ?? m.fonction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
