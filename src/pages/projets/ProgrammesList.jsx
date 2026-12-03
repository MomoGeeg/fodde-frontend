import { Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useProgrammes, useRattacherProjet, useRetirerProjet, STATUTS_PROGRAMME } from "@/api/programmes";
import { useProjets } from "@/api/budgets";
import { messageErreur } from "@/lib/erreurs";
import { montant } from "@/lib/format";

/** Projets d'un programme : liste, retrait, et ajout d'un projet (depuis le programme). */
function ProjetsDuProgramme({ programme, programmes, projets, peutGerer }) {
  const rattacher = useRattacherProjet();
  const retirer = useRetirerProjet();
  const [choix, setChoix] = useState("");
  const navigate = useNavigate();

  const dedans = projets.filter((p) => p.programmeId === programme.id);
  const disponibles = projets.filter((p) => p.programmeId !== programme.id);
  const nomProgramme = (id) => programmes.find((g) => g.id === id)?.titre;

  const ajouter = async () => {
    if (!choix) return;
    try {
      await rattacher.mutateAsync({ programmeId: programme.id, projetId: choix });
      toast.success("Projet ajouté au programme");
      setChoix("");
    } catch (err) {
      toast.error(messageErreur(err, "Ajout impossible"));
    }
  };

  const enlever = async (projetId) => {
    try {
      await retirer.mutateAsync({ programmeId: programme.id, projetId });
      toast.success("Projet retiré du programme");
    } catch (err) {
      toast.error(messageErreur(err, "Retrait impossible"));
    }
  };

  return (
    <div className="space-y-3 bg-[#f5f6f8] px-4 py-4">
      <div className="flex justify-end">
        {peutGerer && (
          <button
            onClick={() => navigate(`/projets/programmes/${programme.id}`)}
            className="flex items-center gap-1.5 rounded-lg border border-[#d6dce5] bg-white px-3 py-1.5 text-sm font-medium text-[#1a1a1a] hover:bg-gray-50"
          >
            <Pencil size={13} /> Modifier le programme
          </button>
        )}
      </div>
      {dedans.length === 0 ? (
        <p className="text-sm text-gray-500">Aucun projet rattaché à ce programme.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {dedans.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-gray-900">
                {p.titre} <span className="text-xs text-gray-500">{p.code}</span>
              </span>
              {peutGerer && (
                <button onClick={() => enlever(p.id)} className="text-gray-400 hover:text-red-600" title="Retirer du programme" aria-label="Retirer du programme">
                  <X size={15} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {peutGerer && disponibles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <select value={choix} onChange={(e) => setChoix(e.target.value)} className="min-w-[260px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">Ajouter un projet</option>
            {disponibles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titre}{p.programmeId ? ` (actuellement dans ${nomProgramme(p.programmeId) ?? "un autre programme"})` : ""}
              </option>
            ))}
          </select>
          <button onClick={ajouter} disabled={!choix || rattacher.isPending} className="flex items-center gap-1.5 rounded-lg bg-[#4a7c2f] px-3 py-2 text-sm font-medium text-white disabled:opacity-60">
            <Plus size={14} /> Ajouter
          </button>
        </div>
      )}
    </div>
  );
}

/** Onglet Programmes : liste des programmes, budget et projets, création et rattachement des projets. */
export default function ProgrammesList({ peutCreer, peutGerer }) {
  const navigate = useNavigate();
  const { data: liste = [], isLoading, error } = useProgrammes();
  const { data: projets = [] } = useProjets();
  const [ouvert, setOuvert] = useState(null);

  return (
    <div className="space-y-4">
      {peutCreer && (
        <div className="flex justify-end">
          <button onClick={() => navigate("/projets/programmes/nouveau")} className="flex items-center gap-1.5 rounded-lg bg-[#4a7c2f] px-3.5 py-2 text-sm font-medium text-white">
            <Plus size={15} /> Nouveau programme
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <p className="p-4 text-sm text-gray-500">Chargement…</p>
        ) : error ? (
          <p className="p-4 text-sm text-red-600">Impossible de charger les programmes.</p>
        ) : liste.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">Aucun programme.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                  <th className="w-8 px-2 py-2.5" />
                  <th className="px-4 py-2.5">Programme</th>
                  <th className="px-4 py-2.5">Domaines</th>
                  <th className="px-4 py-2.5">Durée</th>
                  <th className="px-4 py-2.5 text-center">Projets</th>
                  <th className="px-4 py-2.5 text-right">Budget</th>
                  <th className="px-4 py-2.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {liste.map((p) => {
                  const statut = STATUTS_PROGRAMME[p.statut];
                  const estOuvert = ouvert === p.id;
                  return (
                    <Fragment key={p.id}>
                      <tr onClick={() => setOuvert(estOuvert ? null : p.id)} className="cursor-pointer hover:bg-gray-50">
                        <td className="px-2 py-3 text-gray-400">{estOuvert ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">{p.titre}</p>
                          <p className="text-xs text-gray-500">{p.code}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-700">{p.domaines?.length ? p.domaines.join(", ") : "Non renseigné"}</td>
                        <td className="px-4 py-3 tabular-nums text-gray-700">{p.dureeMois != null ? `${p.dureeMois} mois` : "Non renseignée"}</td>
                        <td className="px-4 py-3 text-center tabular-nums">{p.nombreDeProjets}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{montant(p.budgetTotal)}</td>
                        <td className="px-4 py-3">
                          {statut && <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statut.classe}`}>{statut.libelle}</span>}
                        </td>
                      </tr>
                      {estOuvert && (
                        <tr>
                          <td colSpan={7} className="p-0">
                            <ProjetsDuProgramme programme={p} programmes={liste} projets={projets} peutGerer={peutGerer} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
