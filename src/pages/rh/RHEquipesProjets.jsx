import { useNavigate } from "react-router-dom";
import RoleGate from "@/components/shared/RoleGate";
import { useProjetsLances } from "@/api/equipeProjet";

/** Liste des projets lancés : la RH constitue l'équipe de chacun. */
export default function RHEquipesProjets() {
  const navigate = useNavigate();
  const { data: projets = [], isLoading } = useProjetsLances();

  return (
    <RoleGate allowedRoles={["ROLE_RH", "ROLE_RAF"]}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Équipes des projets</h1>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {isLoading ? (
            <div className="px-6 py-12 text-center text-sm text-gray-400">Chargement…</div>
          ) : projets.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-400">Aucun projet lancé.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Projet
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Statut
                  </th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {projets.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono text-xs text-gray-600">{p.code}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{p.titre}</td>
                    <td className="px-6 py-4 text-xs text-gray-500">{p.statut?.replace(/_/g, " ")}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => navigate(`/rh/equipes/${p.id}`)}
                        className="rounded-lg border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-50 transition-colors"
                      >
                        Ajouter l'équipe
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </RoleGate>
  );
}
