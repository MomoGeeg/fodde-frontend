import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import RoleGate from "@/components/shared/RoleGate";
import {
  FONCTIONS,
  useAjouterMembreEquipe,
  useCandidatsEquipe,
  useEquipeProjet,
  useProjetRH,
  useRetirerMembreEquipe,
} from "@/api/equipeProjet";
import { POLES } from "@/api/rh-data";
import { messageErreur } from "@/lib/erreurs";

const libelleDepartement = (pole) => POLES[pole]?.label ?? "À préciser";

/** Équipe d'un projet : un chargé de projet, puis un ou plusieurs membres. */
export default function RHEquipeProjet() {
  const { projetId } = useParams();
  const navigate = useNavigate();

  const { data: projet } = useProjetRH(projetId);
  const { data: membres = [], isLoading } = useEquipeProjet(projetId);
  const { data: candidats = [] } = useCandidatsEquipe(projetId);
  const ajouter = useAjouterMembreEquipe(projetId);
  const retirer = useRetirerMembreEquipe(projetId);

  const [employeId, setEmployeId] = useState("");
  const chargeDejaLa = membres.some((m) => m.fonction === "CHARGE_PROJET");
  const [fonction, setFonction] = useState("MEMBRE");
  const fonctionChoisie = chargeDejaLa && fonction === "CHARGE_PROJET" ? "MEMBRE" : fonction;

  const soumettre = async (e) => {
    e.preventDefault();
    if (!employeId) return;
    try {
      await ajouter.mutateAsync({ employeId, fonction: fonctionChoisie });
      toast.success("Membre ajouté à l'équipe");
      setEmployeId("");
      setFonction("MEMBRE");
    } catch (err) {
      toast.error(messageErreur(err, "Ajout impossible"));
    }
  };

  const supprimer = async (id) => {
    try {
      await retirer.mutateAsync(id);
      toast.success("Membre retiré de l'équipe");
    } catch (err) {
      toast.error(messageErreur(err, "Retrait impossible"));
    }
  };

  return (
    <RoleGate allowedRoles={["ROLE_RH", "ROLE_RAF"]}>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/rh/equipes")}
            className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{projet?.titre ?? "Équipe du projet"}</h1>
            {projet?.code && <p className="font-mono text-xs text-gray-500">{projet.code}</p>}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="border-b border-gray-100 px-6 py-3 text-sm font-semibold text-gray-800">Équipe</h2>
          {isLoading ? (
            <div className="px-6 py-10 text-center text-sm text-gray-400">Chargement…</div>
          ) : membres.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-gray-400">Aucun membre dans l'équipe.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Nom
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Poste
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Département
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Fonction
                  </th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {membres.map((m) => (
                  <tr key={m.employeId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {m.prenom} {m.nom}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-600">{m.poste}</td>
                    <td className="px-6 py-4 text-xs text-gray-600">{libelleDepartement(m.pole)}</td>
                    <td className="px-6 py-4 text-xs font-medium text-gray-700">{FONCTIONS[m.fonction]}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => supprimer(m.employeId)}
                        disabled={retirer.isPending}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 transition-colors"
                      >
                        Retirer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form onSubmit={soumettre} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-gray-800">Ajouter un membre</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                Employé
              </label>
              <select
                value={employeId}
                onChange={(e) => setEmployeId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-green-500 focus:outline-none"
              >
                <option value="">Choisir…</option>
                {candidats.map((c) => (
                  <option key={c.employeId} value={c.employeId}>
                    {c.prenom} {c.nom}, {c.poste} ({libelleDepartement(c.pole)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                Fonction
              </label>
              <select
                value={fonctionChoisie}
                onChange={(e) => setFonction(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-green-500 focus:outline-none"
              >
                <option value="CHARGE_PROJET" disabled={chargeDejaLa}>
                  Chargé de projet
                </option>
                <option value="MEMBRE">Membre</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!employeId || ajouter.isPending}
              className="rounded-lg px-5 py-2 text-sm font-medium text-white disabled:opacity-60 transition-colors"
              style={{ background: "linear-gradient(135deg, #5A9C3A, #4A7C2F)" }}
            >
              Ajouter
            </button>
          </div>
        </form>
      </div>
    </RoleGate>
  );
}
